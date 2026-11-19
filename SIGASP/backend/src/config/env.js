/**
 * Configuration d'environnement.
 *
 * Charge les variables depuis les fichiers .env et construit une table de
 * configuration utilisable par les plugins, services et contrôleurs.
 */

const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", "..", ".env") });
dotenv.config({ path: path.join(__dirname, "..", "..", "..", ".env") });

const env = {
  appName: process.env.APP_NAME || "SIGASP",
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || "0.0.0.0",
  dbPassword: process.env.DB_PASSWORD || "change_me",
  jwtSecret: process.env.JWT_SECRET || "sigasp_dev_secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1h",
  refreshTokenExpiresInDays: Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS || 30),
  refreshTokenCookieName: process.env.REFRESH_TOKEN_COOKIE_NAME || "sigasp_refresh_token",
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === "true"
      : process.env.NODE_ENV === "production",
  cookieDomain: process.env.COOKIE_DOMAIN || null,
  syncNodeId: process.env.SYNC_NODE_ID || "sigasp-local-node",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  databaseUrl:
    process.env.DATABASE_URL ||
    `postgresql://sigasp_admin:${process.env.DB_PASSWORD || "change_me"}@localhost:5432/sigasp_main`
};

if (env.nodeEnv === "production") {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL est obligatoire en production.");
  }

  if (!process.env.JWT_SECRET || env.jwtSecret === "sigasp_dev_secret") {
    throw new Error("JWT_SECRET doit etre defini avec une valeur non par defaut en production.");
  }
}

module.exports = { env };
