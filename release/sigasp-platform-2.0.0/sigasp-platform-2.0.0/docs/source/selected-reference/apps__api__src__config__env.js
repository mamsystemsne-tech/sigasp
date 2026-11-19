/**
 * Configuration d'environnement.
 *
 * Charge les variables depuis les fichiers .env et construit une table de
 * configuration utilisable par les plugins, services et contrôleurs.
 */

const path = require("path");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");
const net = require("net");

dotenv.config({ path: path.join(__dirname, "..", "..", ".env") });
dotenv.config({ path: path.join(__dirname, "..", "..", "..", "..", ".env") });

const nodeEnv = (process.env.NODE_ENV || "development").trim().toLowerCase();
const supportedNodeEnvironments = new Set(["development", "test", "staging", "production"]);
if (!supportedNodeEnvironments.has(nodeEnv)) {
  throw new Error("NODE_ENV doit etre development, test, staging ou production.");
}
process.env.NODE_ENV = nodeEnv;

const env = {
  appName: process.env.APP_NAME || "SIGASP",
  nodeEnv,
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || "0.0.0.0",
  trustProxy: (process.env.TRUST_PROXY || "").split(",").map((address) => address.trim()).filter(Boolean),
  dbPassword: process.env.DB_PASSWORD || "change_me",
  jwtSecret: process.env.JWT_SECRET || "sigasp_dev_secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "15m",
  refreshTokenExpiresInDays: Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS || 30),
  refreshTokenCookieName: process.env.REFRESH_TOKEN_COOKIE_NAME || "sigasp_refresh_token",
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === "true"
      : nodeEnv === "production" || nodeEnv === "staging",
  cookieDomain: process.env.COOKIE_DOMAIN || null,
  metricsToken: process.env.METRICS_TOKEN || null,
  syncNodeId: process.env.SYNC_NODE_ID || "sigasp-local-node",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  databaseUrl:
    process.env.DATABASE_URL ||
    `postgresql://sigasp_admin:${process.env.DB_PASSWORD || "change_me"}@localhost:5432/sigasp_main`
};

const cookieNamePattern = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
if (!cookieNamePattern.test(env.refreshTokenCookieName)) {
  throw new Error("REFRESH_TOKEN_COOKIE_NAME doit etre un nom de cookie valide.");
}

const cookieDomainPattern = /^\.?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i;
if (env.cookieDomain && !cookieDomainPattern.test(env.cookieDomain)) {
  throw new Error("COOKIE_DOMAIN doit etre un nom de domaine simple sans schema, port ni chemin.");
}

const unrestrictedProxyValues = new Set(["*", "all", "true", "0.0.0.0/0", "::/0"]);
function isValidTrustedProxyAddress(value) {
  const [address, prefix, ...extra] = value.split("/");
  const ipVersion = net.isIP(address);
  if (!ipVersion || extra.length > 0) return false;
  if (prefix === undefined) return true;
  if (!/^\d+$/.test(prefix)) return false;
  const prefixLength = Number(prefix);
  return prefixLength > 0 && prefixLength <= (ipVersion === 4 ? 32 : 128);
}

if (env.trustProxy.some((address) =>
  unrestrictedProxyValues.has(address.toLowerCase()) || !isValidTrustedProxyAddress(address)
)) {
  throw new Error("TRUST_PROXY doit contenir uniquement des IP ou CIDR valides et explicites; les valeurs globales sont interdites.");
}

if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
  throw new Error("PORT doit etre un entier compris entre 1 et 65535.");
}

if (!Number.isInteger(env.refreshTokenExpiresInDays) || env.refreshTokenExpiresInDays < 1) {
  throw new Error("REFRESH_TOKEN_EXPIRES_IN_DAYS doit etre un entier positif.");
}

try {
  const token = jwt.sign({ configurationCheck: true }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresIn
  });
  const payload = jwt.decode(token);
  if (!Number.isFinite(payload?.iat) || !Number.isFinite(payload?.exp) || payload.exp <= payload.iat) {
    throw new Error("invalid token lifetime");
  }
} catch {
  throw new Error("JWT_EXPIRES_IN doit etre une duree strictement positive acceptee par jsonwebtoken.");
}

if (env.nodeEnv === "production" || env.nodeEnv === "staging") {
  if (!env.metricsToken || Buffer.byteLength(env.metricsToken, "utf8") < 32) {
    throw new Error("METRICS_TOKEN doit contenir au moins 32 octets en production et staging.");
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL est obligatoire en production.");
  }

  let databaseUrl;
  try {
    databaseUrl = new URL(process.env.DATABASE_URL);
    if (
      !["postgres:", "postgresql:"].includes(databaseUrl.protocol) ||
      !databaseUrl.hostname ||
      !databaseUrl.pathname || databaseUrl.pathname === "/" ||
      decodeURIComponent(databaseUrl.username) !== "sigasp_app" ||
      Buffer.byteLength(decodeURIComponent(databaseUrl.password), "utf8") < 32 ||
      databaseUrl.hash
    ) {
      throw new Error("invalid database URL");
    }
  } catch {
    throw new Error("DATABASE_URL doit etre une URL PostgreSQL valide avec hote et nom de base.");
  }

  if (!process.env.FRONTEND_URL) {
    throw new Error("FRONTEND_URL doit definir explicitement l'origine web en production.");
  }

  let frontendOrigin;
  try {
    const parsedFrontendUrl = new URL(env.frontendUrl);
    if (
      parsedFrontendUrl.protocol !== "https:" ||
      parsedFrontendUrl.username ||
      parsedFrontendUrl.password ||
      (parsedFrontendUrl.pathname !== "/" && parsedFrontendUrl.pathname !== "") ||
      parsedFrontendUrl.search ||
      parsedFrontendUrl.hash
    ) {
      throw new Error("invalid origin");
    }
    frontendOrigin = parsedFrontendUrl.origin;
  } catch {
    throw new Error("FRONTEND_URL doit etre une origine HTTPS valide sans chemin, identifiant ou parametre.");
  }
  env.frontendUrl = frontendOrigin;

  if (!process.env.JWT_SECRET || env.jwtSecret === "sigasp_dev_secret") {
    throw new Error("JWT_SECRET doit etre defini avec une valeur non par defaut en production.");
  }

  if (Buffer.byteLength(env.jwtSecret, "utf8") < 32) {
    throw new Error("JWT_SECRET doit contenir au moins 32 octets en production pour HS256.");
  }

  if (!env.cookieSecure) {
    throw new Error("COOKIE_SECURE doit etre active en production pour proteger le cookie de refresh.");
  }

}

module.exports = { env };
