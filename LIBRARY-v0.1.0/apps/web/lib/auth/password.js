import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const PARAMETERS = { N: 32768, r: 8, p: 1 };
const KEY_LENGTH = 64;
const MAX_MEMORY = 64 * 1024 * 1024;

async function deriveKey(password, salt) {
  return scrypt(password, salt, KEY_LENGTH, { ...PARAMETERS, maxmem: MAX_MEMORY });
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);
  return `scrypt$${PARAMETERS.N}$${PARAMETERS.r}$${PARAMETERS.p}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password, encodedHash) {
  const parts = typeof encodedHash === "string" ? encodedHash.split("$") : [];
  const [algorithm, cost, blockSize, parallelism, saltValue, keyValue] = parts;
  const salt = saltValue ? Buffer.from(saltValue, "base64url") : randomBytes(16);
  const expected = keyValue ? Buffer.from(keyValue, "base64url") : randomBytes(KEY_LENGTH);
  const hashIsValid = algorithm === "scrypt"
    && Number(cost) === PARAMETERS.N
    && Number(blockSize) === PARAMETERS.r
    && Number(parallelism) === PARAMETERS.p
    && salt.length === 16
    && expected.length === KEY_LENGTH;

  const actual = await deriveKey(password, salt);
  return hashIsValid && timingSafeEqual(actual, expected);
}

export async function burnPasswordVerification(password) {
  await deriveKey(password, randomBytes(16));
}
