/**
 * Module utilitaire partagé : auth.js.
 *
 * Fournit les helpers d'authentification JWT et bcrypt utilisés partout dans
 * l'application pour sécuriser les accès et vérifier les mots de passe.
 */

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createError } = require("./errors");

async function hashPassword(password) {
  // Génère une empreinte sécurisée à partir d'un mot de passe en clair.
  return bcrypt.hash(password, 12);
}

async function verifyPassword(password, passwordHash) {
  // Compare un mot de passe en clair avec son hash stocké en base.
  return bcrypt.compare(password, passwordHash);
}

function signAccessToken(payload, secret, expiresIn) {
  return jwt.sign(payload, secret, { expiresIn });
}

function verifyAccessToken(token, secret) {
  try {
    return jwt.verify(token, secret);
  } catch (error) {
    throw createError("Token invalide ou expire", 401);
  }
}

module.exports = {
  hashPassword,
  signAccessToken,
  verifyAccessToken,
  verifyPassword
};
