const crypto = require("crypto");
const { Inject, Injectable, UnauthorizedException } = require("@nestjs/common");
const { sessionToken, uuid } = require("./http");
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const hashToken = token => crypto.createHash("sha256").update(token).digest("hex");
const verifyPassword = async (password, stored) => {
  const [salt, digest] = stored.split(":"); if (!salt || !digest) return false;
  const actual = await new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, (error, derived) => error ? reject(error) : resolve(derived.toString("hex"))));
  return crypto.timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(digest, "hex"));
};
class AuthService {
  constructor(db) { this.db = db; }
  async createSession(userId) { const token = crypto.randomBytes(32).toString("base64url"); const expiresAt = new Date(Date.now() + TOKEN_TTL_MS); await this.db("sessions").insert({ id: uuid(), user_id: userId, token_hash: hashToken(token), expires_at: expiresAt }); return { token, expiresAt }; }
  async userFor(request) { const token = sessionToken(request); const session = await this.db("sessions").where({ token_hash: hashToken(token) }).whereNull("revoked_at").where("expires_at", ">", new Date()).first(); if (!session) throw new UnauthorizedException(); const user = await this.db("users").where({ id: session.user_id }).first(); if (!user) throw new UnauthorizedException(); return user; }
  async logout(request) { const token = sessionToken(request); await this.db("sessions").where({ token_hash: hashToken(token) }).whereNull("revoked_at").update({ revoked_at: new Date() }); }
}
Injectable()(AuthService); Inject("KNEX")(AuthService, undefined, 0);
module.exports = {
  AuthService,
  hashPassword: async password => {
    const salt = crypto.randomBytes(16).toString("hex");
    const digest = await new Promise((resolve, reject) => {
      crypto.scrypt(password, salt, 64, (error, derived) => {
        if (error) reject(error);
        else resolve(derived.toString("hex"));
      });
    });
    return `${salt}:${digest}`;
  },
  verifyPassword
};
