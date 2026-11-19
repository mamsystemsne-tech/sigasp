/**
 * Plugin d'observabilité.
 *
 * Capture les métriques HTTP pour chaque requête et expose des endpoints
 * de readiness, liveness et des métriques de type Prometheus.
 */

const fp = require("fastify-plugin");
const { env } = require("../config/env");

/**
 * Normalise la route utilisée pour les métriques.
 *
 * Préfère le routerPath Fastify pour obtenir le pattern de route et évite
 * d'exposer des paramètres dynamiques dans les métriques.
 */
function normalizeRoute(request) {
  return request.routerPath || request.routeOptions?.url || request.url?.split("?")[0] || "unknown";
}

/**
 * Formate les labels Prometheus pour un ensemble de paires clé/valeur.
 */
function formatLabels(labels) {
  const entries = Object.entries(labels).map(([key, value]) => `${key}="${String(value).replace(/"/g, '\\"')}"`);
  return entries.length ? `{${entries.join(",")}}` : "";
}

/**
 * Construit un stockage en mémoire des métriques HTTP.
 *
 * Capture les compteurs et les durées des requêtes pour l'endpoint /metrics.
 */
function buildMetricsStore() {
  const counters = new Map();
  const durations = new Map();

  function key(metric, labels) {
    return `${metric}${formatLabels(labels)}`;
  }

  return {
    recordHttp({ method, route, statusCode, durationMs }) {
      const statusClass = `${Math.floor(Number(statusCode || 0) / 100)}xx`;
      const labels = { method, route, status: statusClass };
      const counterKey = key("http_requests_total", labels);
      const durationKey = key("http_request_duration_ms_sum", labels);
      const countKey = key("http_request_duration_ms_count", labels);

      counters.set(counterKey, (counters.get(counterKey) || 0) + 1);
      durations.set(durationKey, (durations.get(durationKey) || 0) + Number(durationMs || 0));
      durations.set(countKey, (durations.get(countKey) || 0) + 1);
    },
    render() {
      const lines = [
        "# HELP sigasp_up Application availability.",
        "# TYPE sigasp_up gauge",
        "sigasp_up 1",
        "# HELP http_requests_total Total HTTP requests by route and status class.",
        "# TYPE http_requests_total counter"
      ];

      for (const [metric, value] of counters.entries()) {
        lines.push(`${metric} ${value}`);
      }

      lines.push(
        "# HELP http_request_duration_ms_sum Sum of HTTP request durations in milliseconds.",
        "# TYPE http_request_duration_ms_sum counter"
      );

      for (const [metric, value] of durations.entries()) {
        lines.push(`${metric} ${Number(value).toFixed(3)}`);
      }

      return `${lines.join("\n")}\n`;
    }
  };
}

async function observabilityPlugin(fastify) {
  const metrics = buildMetricsStore();
  fastify.decorate("metrics", metrics);

  fastify.addHook("onRequest", async (request) => {
    request.metricsStartedAt = process.hrtime.bigint();
  });

  fastify.addHook("onResponse", async (request, reply) => {
    const startedAt = request.metricsStartedAt || process.hrtime.bigint();
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    metrics.recordHttp({
      method: request.method,
      route: normalizeRoute(request),
      statusCode: reply.statusCode,
      durationMs
    });
  });

  fastify.get("/live", async () => ({
    status: "ok",
    app: env.appName,
    uptime: Math.round(process.uptime())
  }));

  fastify.get("/ready", async (request, reply) => {
    try {
      await fastify.db.raw("select 1 as ok");
      return {
        status: "ready",
        app: env.appName,
        database: "up"
      };
    } catch (error) {
      request.log.error({ err: error }, "readiness check failed");
      return reply.code(503).send({
        status: "not_ready",
        app: env.appName,
        database: "down"
      });
    }
  });

  fastify.get("/metrics", async (request, reply) => {
    reply.type("text/plain; version=0.0.4; charset=utf-8");
    return metrics.render();
  });
}

module.exports = fp(observabilityPlugin, {
  name: "observability-plugin"
});
