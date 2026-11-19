/**
 * Module utilitaire partagé : dbClientHelper.js.
 *
 * Contient des fonctions et des services réutilisables dans l'ensemble de
 * l'application backend.
 */

function isPgClient(executor) {
  if (!executor || !executor.client) return false;
  try {
    const client = executor.client?.config?.client || executor.client?.dialect;
    if (!client) return false;
    const name = String(client).toLowerCase();
    return name.includes('pg') || name.includes('postgres');
  } catch (err) {
    return false;
  }
}

module.exports = { isPgClient };
