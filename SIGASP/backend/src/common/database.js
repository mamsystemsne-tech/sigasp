/**
 * Module utilitaire partagé : database.js.
 *
 * Initialise la connexion Knex en fonction de l'environnement et gère la
 * destruction propre de la connexion à la fermeture du serveur.
 */

const knex = require("knex");
const config = require("../../knexfile");

let instance = null;

/**
 * Crée une instance Knex en fonction de l'environnement actif.
 *
 * @returns {object} Instance Knex.
 */
function createDatabase() {
  const env = process.env.NODE_ENV || "development";
  return knex(config[env] || config.development);
}

function getDatabase() {
  if (!instance) {
    instance = createDatabase();
  }

  return instance;
}

async function closeDatabase() {
  if (instance) {
    await instance.destroy();
    instance = null;
  }
}

module.exports = {
  closeDatabase,
  getDatabase
};
