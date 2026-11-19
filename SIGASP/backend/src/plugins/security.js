/**
 * Security plugin.
 *
 * Configure les protections HTTP, le rate limiting global et la validation
 * des en-têtes pour sécuriser les endpoints de l'API.
 */

const fp = require("fastify-plugin");
const rateLimit = require("@fastify/rate-limit");
const helmet = require("@fastify/helmet");

async function securityPlugin(fastify) {
  const authAttempts = new Map();
  const authWindowMs = 15 * 60 * 1000;
  const authMaxAttempts = 5;

  function getRoutePath(request) {
    return request.routeOptions?.url || request.routerPath || request.url.split("?")[0];
  }

  function isAuthLimitedRoute(request) {
    const routePath = getRoutePath(request);
    return routePath === "/api/auth/login" || routePath === "/api/auth/register";
  }

  function getAuthRateLimitKey(request) {
    return `${request.ip}-${request.headers['user-agent'] || 'unknown'}`;
  }

  function pruneExpiredAuthAttempts(now = Date.now()) {
    for (const [key, state] of authAttempts.entries()) {
      if (state.resetAt <= now) {
        authAttempts.delete(key);
      }
    }
  }

  /**
   * Configure les headers de sécurité HTTP et le rate limiting global.
   *
   * Cette fonction s'exécute au démarrage de Fastify avant l'enregistrement
   * des routes métier.
   */
  await fastify.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"]
      }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: "same-origin" }
  });

  // Rate limiting global
  await fastify.register(rateLimit, {
    max: 100, // 100 requêtes par fenêtre
    timeWindow: '1 minute',
    skipOnError: true,
    keyGenerator: (req) => {
      // Utiliser l'IP et l'user agent pour éviter les attaques par rotation d'IP
      return `${req.ip}-${req.headers['user-agent'] || 'unknown'}`;
    },
    errorResponseBuilder: (req, context) => {
      return {
        error: 'Trop de requêtes',
        message: `Trop de requêtes depuis cette adresse IP. Réessayez dans ${context.after} secondes.`,
        retryAfter: context.after
      };
    }
  });

  // Rate limiting plus strict pour l'authentification
  fastify.addHook('preHandler', async (request, reply) => {
    if (!isAuthLimitedRoute(request)) {
      return;
    }

    const now = Date.now();
    pruneExpiredAuthAttempts(now);

    const key = getAuthRateLimitKey(request);
    const current = authAttempts.get(key) || { count: 0, resetAt: now + authWindowMs };
    if (current.resetAt <= now) {
      current.count = 0;
      current.resetAt = now + authWindowMs;
    }

    if (current.count >= authMaxAttempts) {
      const retryAfter = Math.ceil((current.resetAt - now) / 1000);
      reply.header('Retry-After', retryAfter);
      return reply.code(429).send({
        error: 'Trop de tentatives de connexion',
        message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
        retryAfter
      });
    }
  });

  fastify.addHook('onResponse', async (request, reply) => {
    if (!isAuthLimitedRoute(request)) {
      return;
    }

    const key = getAuthRateLimitKey(request);
    if (reply.statusCode < 400) {
      authAttempts.delete(key);
      return;
    }

    const now = Date.now();
    const current = authAttempts.get(key) || { count: 0, resetAt: now + authWindowMs };
    if (current.resetAt <= now) {
      current.count = 0;
      current.resetAt = now + authWindowMs;
    }
    current.count += 1;
    authAttempts.set(key, current);
  });

  // Headers de sécurité
  fastify.addHook('onSend', async (request, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('X-XSS-Protection', '1; mode=block');
    reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    reply.header('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    reply.header('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');

    return payload;
  });

  fastify.addHook('preHandler', async (request, reply) => {
    const jsonMethods = ['POST', 'PUT', 'PATCH'];
    const contentType = request.headers['content-type'] || '';
    const contentLength = Number(request.headers['content-length'] || 0);
    if (
      jsonMethods.includes(request.method) &&
      getRoutePath(request).startsWith('/api/') &&
      contentLength > 0 &&
      !(typeof request.isMultipart === 'function' && request.isMultipart()) &&
      !contentType.includes('application/json')
    ) {
      return reply.code(415).send({
        error: 'Content-Type must be application/json',
        message: 'Les requêtes POST, PUT et PATCH doivent utiliser application/json.'
      });
    }
  });

  // Logging de sécurité
  fastify.addHook('onResponse', async (request, reply) => {
    if (reply.statusCode >= 400) {
      request.log.warn({
        security: true,
        ip: request.ip,
        userAgent: request.headers['user-agent'],
        method: request.method,
        url: request.url,
        statusCode: reply.statusCode,
        userId: request.user?.sub
      }, 'Requête suspecte détectée');
    }
  });
}

module.exports = fp(securityPlugin, {
  name: 'security-plugin'
});
