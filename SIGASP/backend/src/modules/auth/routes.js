/**
 * Routes module for auth.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildAuthRepository = require("./repository");
const buildAuthService = require("./service");
const { env } = require("../../config/env");

function parseCookies(cookieHeader = "") {
  return cookieHeader.split(";").reduce((cookies, entry) => {
    const [rawName, ...rawValue] = entry.trim().split("=");
    if (!rawName) {
      return cookies;
    }

    cookies[rawName] = decodeURIComponent(rawValue.join("="));
    return cookies;
  }, {});
}

function getRefreshTokenFromRequest(request) {
  return (
    request.body?.refreshToken ||
    parseCookies(request.headers.cookie || "")[env.refreshTokenCookieName] ||
    null
  );
}

function buildRefreshCookie(token, maxAgeSeconds) {
  const parts = [
    `${env.refreshTokenCookieName}=${encodeURIComponent(token || "")}`,
    "Path=/api/auth",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${maxAgeSeconds}`
  ];

  if (env.cookieSecure) {
    parts.push("Secure");
  }

  if (env.cookieDomain) {
    parts.push(`Domain=${env.cookieDomain}`);
  }

  return parts.join("; ");
}

function setRefreshTokenCookie(reply, token) {
  const maxAgeSeconds = env.refreshTokenExpiresInDays * 24 * 60 * 60;
  reply.header("Set-Cookie", buildRefreshCookie(token, maxAgeSeconds));
}

function clearRefreshTokenCookie(reply) {
  reply.header("Set-Cookie", buildRefreshCookie("", 0));
}

function requestContext(request) {
  return {
    ip: request.ip || request.headers["x-forwarded-for"] || null,
    userAgent: request.headers["user-agent"] || null
  };
}

async function auditAuthAction(fastify, request, action, user) {
  if (!fastify.audit || !user) {
    return;
  }

  const organizationId = user.organizationId ?? user.organization_id ?? null;
  request.user = {
    sub: user.id,
    organizationId,
    organization_id: organizationId,
    tenantId: user.tenantId ?? user.tenant_id ?? organizationId,
    tenant_id: user.tenantId ?? user.tenant_id ?? organizationId
  };

  await fastify.audit.logAction(request, action, {
    entityType: "auth",
    entityId: user.id,
    userId: user.id,
    organizationId,
    tenantId: user.tenantId ?? user.tenant_id ?? organizationId
  });
}

const authBodySchemas = {
  login: {
    type: "object",
    required: ["email", "password"],
    additionalProperties: false,
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string", minLength: 8 },
      mfaCode: { type: "string", pattern: "^\\d{6}$" }
    }
  },
  refresh: {
    type: "object",
    additionalProperties: false,
    properties: {
      refreshToken: { type: "string", minLength: 1 }
    }
  },
  logout: {
    type: "object",
    additionalProperties: false,
    properties: {
      refreshToken: { type: "string", minLength: 1 }
    }
  },
  mfaVerify: {
    type: "object",
    required: ["code"],
    additionalProperties: false,
    properties: {
      code: { type: "string", pattern: "^\\d{6}$" }
    }
  },
  mfaDisable: {
    type: "object",
    required: ["password"],
    additionalProperties: false,
    properties: {
      password: { type: "string", minLength: 8 },
      code: { type: "string", pattern: "^\\d{6}$" }
    }
  }
};

async function authRoutes(fastify) {
  const authRepository = buildAuthRepository(fastify.db);
  const authService = buildAuthService({
    authRepository,
    authProvider: fastify.auth,
    refreshTokens: fastify.auth.refreshTokens
  });

  fastify.post("/register", async (request, reply) => {
    const result = await authService.register(request.body);
    return reply.code(201).send(result);
  });

  fastify.post(
    "/users",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("auth:manage")]
    },
    async (request, reply) => {
      const result = await fastify.withTenantContext(request.user, (trx) =>
        authService.createUser(request.body, request.user, trx)
      );
      return reply.code(201).send(result);
    }
  );

  fastify.post(
    "/login",
    { schema: { body: authBodySchemas.login } },
    async (request, reply) => {
      const result = await authService.login(request.body, requestContext(request));
      setRefreshTokenCookie(reply, result.refreshToken);
      await auditAuthAction(fastify, request, "LOGIN", result.user);
      return result;
    }
  );

  fastify.post(
    "/refresh",
    { schema: { body: authBodySchemas.refresh } },
    async (request, reply) => {
      const refreshToken = getRefreshTokenFromRequest(request);
      const result = await authService.refreshToken({ refreshToken }, requestContext(request));
      setRefreshTokenCookie(reply, result.refreshToken);
      return result;
    }
  );

  fastify.post(
    "/logout",
    { schema: { body: authBodySchemas.logout } },
    async (request, reply) => {
      const refreshToken = getRefreshTokenFromRequest(request);
      const revokedToken = refreshToken ? await fastify.auth.refreshTokens.revoke(refreshToken) : null;
      clearRefreshTokenCookie(reply);

      if (revokedToken) {
        await fastify.audit.logAction(request, "LOGOUT", {
          entityType: "auth",
          entityId: revokedToken.user_id,
          userId: revokedToken.user_id,
          organizationId: revokedToken.organization_id,
          tenantId: revokedToken.tenant_id
        });
      }

      return { success: true };
    }
  );

  fastify.post(
    "/logout-all",
    {
      preHandler: fastify.authenticate
    },
    async (request, reply) => {
      await auditAuthAction(fastify, request, "LOGOUT_ALL", {
        id: Number(request.user.sub),
        organizationId: request.user.organizationId,
        tenantId: request.user.tenantId
      });
      clearRefreshTokenCookie(reply);
      return authService.logoutAll(Number(request.user.sub));
    }
  );

  fastify.post(
    "/mfa/setup",
    {
      preHandler: fastify.authenticate
    },
    async (request) => {
      const result = await authService.setupMfa(Number(request.user.sub));
      await fastify.audit.logAction(request, "MFA_SETUP_STARTED", {
        entityType: "auth",
        entityId: Number(request.user.sub),
        userId: Number(request.user.sub),
        organizationId: request.user.organizationId,
        tenantId: request.user.tenantId
      });
      return result;
    }
  );

  fastify.post(
    "/mfa/verify",
    {
      preHandler: fastify.authenticate,
      schema: { body: authBodySchemas.mfaVerify }
    },
    async (request) => {
      const result = await authService.verifyMfaSetup(Number(request.user.sub), request.body);
      await fastify.audit.logAction(request, "MFA_ENABLED", {
        entityType: "auth",
        entityId: Number(request.user.sub),
        userId: Number(request.user.sub),
        organizationId: request.user.organizationId,
        tenantId: request.user.tenantId
      });
      return result;
    }
  );

  fastify.post(
    "/mfa/disable",
    {
      preHandler: fastify.authenticate,
      schema: { body: authBodySchemas.mfaDisable }
    },
    async (request) => {
      const result = await authService.disableMfa(Number(request.user.sub), request.body);
      await fastify.audit.logAction(request, "MFA_DISABLED", {
        entityType: "auth",
        entityId: Number(request.user.sub),
        userId: Number(request.user.sub),
        organizationId: request.user.organizationId,
        tenantId: request.user.tenantId
      });
      return result;
    }
  );

  fastify.get(
    "/me",
    {
      preHandler: fastify.authenticate
    },
    async (request) => authService.profile(Number(request.user.sub))
  );

  fastify.get(
    "/users",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("auth:read")]
    },
    async (request) => authService.listUsers(request.user)
  );

  fastify.patch(
    "/users/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("auth:manage")]
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        authService.updateUser(Number(request.params.id), request.body, request.user, trx)
      )
  );

  fastify.delete(
    "/users/:id",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("auth:manage")]
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) => authService.deleteUser(Number(request.params.id), request.user, trx))
  );

  fastify.patch(
    "/users/:id/password",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("auth:manage")]
    },
    async (request) =>
      fastify.withTenantContext(request.user, (trx) =>
        authService.resetUserPassword(Number(request.params.id), request.body, request.user, trx)
      )
  );
}

module.exports = authRoutes;
