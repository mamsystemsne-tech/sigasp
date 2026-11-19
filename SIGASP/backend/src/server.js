/**
 * Server startup script.
 *
 * Initialise l'application Fastify construite par `app.js` et démarre
 * l'instance HTTP sur les paramètres de configuration fournis par
 * `config/env.js`.
 */

const app = require("./app");
const { env } = require("./config/env");

/**
 * Démarre le serveur HTTP.
 *
 * Écoute sur l'hôte et le port configurés et journalise le résultat du démarrage.
 * Ce script expose les endpoints de vérification de santé du backend,
 * notamment `/health` et `/status`, sur le protocole HTTP local.
 * En cas d'échec, le processus se termine avec un code d'erreur.
 */
async function start() {
  try {
    await app.listen({ port: env.port, host: env.host });
    app.log.info(`${env.appName} API listening on http://${env.host}:${env.port}`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

/**
 * Arrête le serveur de manière gracieuse.
 *
 * Ferme l'instance Fastify et termine le processus après les opérations
 * de nettoyage pour éviter les connexions ou ressources non libérées.
 *
 * @param {string} signal Nom du signal de terminaison.
 */
async function shutdown(signal) {
  try {
    app.log.info({ signal }, "Shutting down server gracefully");
    await app.close();
    process.exit(0);
  } catch (error) {
    app.log.error({ err: error, signal }, "Error during shutdown");
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();
