'use strict';

const {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} = require('node:crypto');
const { ConfigService } = require('@nestjs/config');
const { Inject, Injectable } = require('@nestjs/common');

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const MFA_KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const RECOVERY_CODE_PATTERN = /^[A-F0-9]{20}$/;
const TOTP_PERIOD_SECONDS = 30;
const TOTP_WINDOW_STEPS = 1;
const RECOVERY_CODE_COUNT = 10;

function encodeBase32(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

function decodeBase32(value) {
  if (typeof value !== 'string' || !/^[A-Z2-7]+$/.test(value)) {
    throw new TypeError('Invalid MFA secret encoding');
  }

  let bits = 0;
  let accumulator = 0;
  const output = [];
  for (const character of value) {
    accumulator = (accumulator << 5) | BASE32_ALPHABET.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      output.push((accumulator >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

function generateTotpCode(secret, step) {
  if (!Number.isSafeInteger(step) || step < 0) throw new TypeError('Invalid TOTP step');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', decodeBase32(secret)).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const value = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return String(value).padStart(6, '0');
}

function verifyTotpCode(secret, code, now = Date.now(), lastUsedStep = -1) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)
    || !Number.isFinite(now) || !Number.isSafeInteger(lastUsedStep)) return null;

  const currentStep = Math.floor(now / (TOTP_PERIOD_SECONDS * 1000));
  let matchedStep = null;
  for (let offset = -TOTP_WINDOW_STEPS; offset <= TOTP_WINDOW_STEPS; offset += 1) {
    const step = currentStep + offset;
    if (step < 0 || step <= lastUsedStep) continue;
    const expected = Buffer.from(generateTotpCode(secret, step));
    const supplied = Buffer.from(code);
    if (timingSafeEqual(expected, supplied)) matchedStep = step;
  }
  return matchedStep;
}

function normalizeRecoveryCode(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/-/g, '').toUpperCase();
  return RECOVERY_CODE_PATTERN.test(normalized) ? normalized : null;
}

function hashRecoveryCode(code) {
  const normalized = normalizeRecoveryCode(code);
  if (!normalized) return null;
  return createHash('sha256').update(normalized).digest('hex');
}

class MfaService {
  constructor(configService) {
    this.configService = configService;
  }

  getEncryptionKey() {
    const encoded = this.configService.get('MFA_ENCRYPTION_KEY');
    if (typeof encoded !== 'string' || !MFA_KEY_PATTERN.test(encoded)) {
      throw new Error('MFA_ENCRYPTION_KEY must be a base64url-encoded 32-byte key');
    }
    const key = Buffer.from(encoded, 'base64url');
    if (key.length !== 32 || key.toString('base64url') !== encoded) {
      throw new Error('MFA_ENCRYPTION_KEY must be a base64url-encoded 32-byte key');
    }
    return key;
  }

  generateSecret() {
    return encodeBase32(randomBytes(20));
  }

  encryptSecret(secret) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.getEncryptionKey(), iv);
    cipher.setAAD(Buffer.from('sigasp-auth-mfa-v1'));
    const ciphertext = Buffer.concat([
      cipher.update(secret, 'utf8'),
      cipher.final(),
    ]);
    return {
      secretCiphertext: ciphertext.toString('base64url'),
      secretIv: iv.toString('base64url'),
      secretTag: cipher.getAuthTag().toString('base64url'),
    };
  }

  decryptSecret(factor) {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.getEncryptionKey(),
      Buffer.from(factor.secret_iv, 'base64url'),
    );
    decipher.setAAD(Buffer.from('sigasp-auth-mfa-v1'));
    decipher.setAuthTag(Buffer.from(factor.secret_tag, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(factor.secret_ciphertext, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }

  createRecoveryCodes() {
    const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => {
      const raw = randomBytes(10).toString('hex').toUpperCase();
      return raw.match(/.{4}/g).join('-');
    });
    return {
      codes,
      hashes: codes.map((code) => hashRecoveryCode(code)),
    };
  }

  getProvisioningUri(email, secret) {
    const label = encodeURIComponent(`SIGASP:${email}`);
    const parameters = new URLSearchParams({
      secret,
      issuer: 'SIGASP',
      algorithm: 'SHA1',
      digits: '6',
      period: String(TOTP_PERIOD_SECONDS),
    });
    return `otpauth://totp/${label}?${parameters.toString()}`;
  }
}

Inject(ConfigService)(MfaService, undefined, 0);
Injectable()(MfaService);

module.exports = {
  MfaService,
  decodeBase32,
  encodeBase32,
  generateTotpCode,
  hashRecoveryCode,
  normalizeRecoveryCode,
  verifyTotpCode,
};
