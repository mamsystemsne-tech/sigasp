const { BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } = require("@nestjs/common");
const crypto = require("crypto");

const uuid = () => crypto.randomUUID();
const requiredString = (value, field, max = 10000) => {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new BadRequestException(`${field} is invalid`);
  return value.trim();
};
const email = value => { const parsed = requiredString(value, "email", 320).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed)) throw new BadRequestException("email is invalid"); return parsed; };
const page = query => ({ limit: Math.min(Math.max(Number(query.limit) || 25, 1), 100), offset: Math.max(Number(query.offset) || 0, 0) });
const notFound = () => { throw new NotFoundException(); };
const owner = (row, userId) => { if (!row) notFound(); if (row.owner_id && row.owner_id !== userId) throw new ForbiddenException(); return row; };
const sessionToken = request => { const header = request.headers.authorization || ""; if (!header.startsWith("Bearer ")) throw new UnauthorizedException(); return header.slice(7); };
module.exports = { uuid, requiredString, email, page, notFound, owner, sessionToken, UnauthorizedException };
