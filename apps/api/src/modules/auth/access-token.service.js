'use strict';

const { createHmac, randomUUID, timingSafeEqual } = require('node:crypto');
const { Inject, Injectable } = require('@nestjs/common');
const { ConfigService } = require('@nestjs/config');
const { z } = require('zod');

const claimsSchema = z.object({
  iss: z.literal('sigasp'),
  aud: z.literal('sigasp-api'),
  sub: z.string().uuid(),
  tid: z.string().uuid(),
  sid: z.string().uuid(),
  jti: z.string().uuid(),
  iat: z.number().int(),
  exp: z.number().int(),
});

function decodeBase64Url(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    return Buffer.from(value, 'base64url');
  } catch {
    return null;
  }
}

function parseDurationSeconds(value) {
  const match = /^([1-9]\d*)(s|m|h|d)$/.exec(value);
  if (!match) throw new Error('JWT_ACCESS_TTL doit être une durée positive en s, m, h ou d.');
  const multiplier = { s: 1, m: 60, h: 3600, d: 86400 }[match[2]];
  const seconds = Number(match[1]) * multiplier;
  if (!Number.isSafeInteger(seconds) || seconds > 3600) {
    throw new Error('JWT_ACCESS_TTL ne peut pas dépasser une heure.');
  }
  return seconds;
}

class AccessTokenService {
  constructor(configService) {
    this.secret = configService.get('JWT_ACCESS_SECRET');
    this.ttlSeconds = parseDurationSeconds(configService.get('JWT_ACCESS_TTL'));
    if (typeof this.secret !== 'string' || Buffer.byteLength(this.secret) < 32) {
      throw new Error('JWT_ACCESS_SECRET doit contenir au moins 32 octets.');
    }
  }

  sign(user, sessionId, now = Math.floor(Date.now() / 1000)) {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({
      iss: 'sigasp',
      aud: 'sigasp-api',
      sub: user.id,
      tid: user.tenant_id,
      sid: sessionId,
      jti: randomUUID(),
      iat: now,
      exp: now + this.ttlSeconds,
    })).toString('base64url');
    const content = `${header}.${payload}`;
    const signature = createHmac('sha256', this.secret).update(content).digest('base64url');
    return { accessToken: `${content}.${signature}`, expiresIn: this.ttlSeconds };
  }

  verify(token, now = Math.floor(Date.now() / 1000)) {
    if (typeof token !== 'string' || token.length > 8192) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const headerBytes = decodeBase64Url(parts[0]);
    const payloadBytes = decodeBase64Url(parts[1]);
    const suppliedSignature = decodeBase64Url(parts[2]);
    if (!headerBytes || !payloadBytes || !suppliedSignature) return null;

    let header;
    let payload;
    try {
      header = JSON.parse(headerBytes.toString('utf8'));
      payload = JSON.parse(payloadBytes.toString('utf8'));
    } catch {
      return null;
    }
    if (!header || header.alg !== 'HS256' || header.typ !== 'JWT') return null;

    const expectedSignature = createHmac('sha256', this.secret)
      .update(`${parts[0]}.${parts[1]}`)
      .digest();
    if (suppliedSignature.length !== expectedSignature.length
      || !timingSafeEqual(suppliedSignature, expectedSignature)) return null;

    const claims = claimsSchema.safeParse(payload);
    if (!claims.success) return null;
    if (claims.data.exp <= now || claims.data.iat > now + 30 || claims.data.exp <= claims.data.iat) return null;
    return claims.data;
  }
}

Inject(ConfigService)(AccessTokenService, undefined, 0);
Injectable()(AccessTokenService);

module.exports = { AccessTokenService, parseDurationSeconds };
