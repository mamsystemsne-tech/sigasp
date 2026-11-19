'use strict';

const {
  randomBytes,
  scrypt: scryptCallback,
  timingSafeEqual,
} = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(scryptCallback);
const COST = 16384;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 64 * 1024 * 1024;
const FORMAT = 'scrypt';

async function derive(password, salt, cost = COST, blockSize = BLOCK_SIZE, parallelization = PARALLELIZATION) {
  return scrypt(password, salt, KEY_LENGTH, {
    N: cost,
    r: blockSize,
    p: parallelization,
    maxmem: MAX_MEMORY,
  });
}

async function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 1024) {
    throw new TypeError('Le mot de passe doit contenir entre 12 et 1024 caractères.');
  }
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return [FORMAT, COST, BLOCK_SIZE, PARALLELIZATION, salt.toString('base64url'), key.toString('base64url')].join('$');
}

async function verifyPassword(password, encoded) {
  if (typeof password !== 'string' || typeof encoded !== 'string') return false;
  const parts = encoded.split('$');
  if (parts.length !== 6 || parts[0] !== FORMAT) return false;

  const [, costText, blockSizeText, parallelizationText, saltText, keyText] = parts;
  const cost = Number(costText);
  const blockSize = Number(blockSizeText);
  const parallelization = Number(parallelizationText);
  if (!Number.isSafeInteger(cost) || cost < 2 ** 14 || cost > 2 ** 18
    || !Number.isSafeInteger(blockSize) || blockSize < 1 || blockSize > 16
    || !Number.isSafeInteger(parallelization) || parallelization < 1 || parallelization > 4) {
    return false;
  }

  let salt;
  let expected;
  try {
    salt = Buffer.from(saltText, 'base64url');
    expected = Buffer.from(keyText, 'base64url');
  } catch {
    return false;
  }
  if (salt.length !== 16 || expected.length !== KEY_LENGTH) return false;

  const actual = await derive(password, salt, cost, blockSize, parallelization);
  return timingSafeEqual(actual, expected);
}

module.exports = { hashPassword, verifyPassword };
