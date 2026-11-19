/**
 * Service layer for auth.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { roleSchema, z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { legacyRoleMappings } = require("../../common/rbac");
const { buildOtpAuthUri, generateSecret, verifyTotp } = require("../../common/mfa");
const { validate } = require("../../common/validation");

const registerSchema = z.object({
  fullName: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(8)
});
const manageCreateUserSchema = z.object({
  fullName: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(8),
  role: roleSchema
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  mfaCode: z.string().regex(/^\d{6}$/).optional()
});

const updateUserSchema = z.object({
  fullName: z.string().min(3).optional(),
  email: z.string().email().optional(),
  role: roleSchema.optional()
});
const resetPasswordSchema = z.object({
  password: z.string().min(8)
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1)
});

const logoutSchema = z.object({
  refreshToken: z.string().optional()
});

const mfaVerifySchema = z.object({
  code: z.string().regex(/^\d{6}$/)
});

const mfaDisableSchema = z.object({
  password: z.string().min(8),
  code: z.string().regex(/^\d{6}$/).optional()
});

function getActorOrganizationId(actor) {
  return actor?.organizationId ?? actor?.organization_id ?? null;
}

function getActorTenantId(actor) {
  return actor?.tenantId ?? actor?.tenant_id ?? getActorOrganizationId(actor);
}

function isPlatformAdmin(actor) {
  return ["SUPER_ADMIN", "ADMIN"].includes(actor?.role);
}

const enterpriseAssignableRoles = [
  "ORG_ADMIN",
  "PROCUREMENT",
  "FINANCE",
  "PHARMACY",
  "WAREHOUSE",
  "AUDITOR",
  "VIEWER"
];

function getAssignableRoles(actor) {
  if (isPlatformAdmin(actor)) {
    return ["SUPER_ADMIN", ...enterpriseAssignableRoles, "AGENT"];
  }

  if (actor?.role === "ORG_ADMIN") {
    return [...enterpriseAssignableRoles, "AGENT"];
  }

  if (actor?.role === "MANAGER") {
    return ["PROCUREMENT", "FINANCE", "PHARMACY", "WAREHOUSE", "AUDITOR", "VIEWER", "AGENT"];
  }

  return [];
}

function assertCanAssignRole(actor, role) {
  const mappedRole = legacyRoleMappings[role] || role;
  if (!getAssignableRoles(actor).includes(mappedRole)) {
    throw createError("Attribution de role non autorisee", 403, {
      role,
      mappedRole,
      actorRole: actor?.role || null
    });
  }

  return mappedRole;
}

function assertCanManageTargetRole(actor, targetRole) {
  if (!isPlatformAdmin(actor) && ["SUPER_ADMIN", "ADMIN"].includes(targetRole)) {
    throw createError("Gestion de ce role non autorisee", 403, {
      targetRole,
      actorRole: actor?.role || null
    });
  }
}

function buildTokenPayload(user) {
  const organizationId = user.organization_id ?? null;
  const tenantId = user.tenant_id ?? user.tenantId ?? organizationId;

  return {
    user_id: user.id,
    sub: user.id,
    email: user.email,
    role: user.role,
    permissions: authProviderSafePermissions(user.role),
    organizationId,
    organization_id: organizationId,
    tenantId,
    tenant_id: tenantId
  };
}

function authProviderSafePermissions(role) {
  try {
    const { getPermissionsForRole } = require("../../common/rbac");
    return getPermissionsForRole(role);
  } catch {
    return [];
  }
}

function ensureSameOrganization(targetUser, actor) {
  if (!actor || isPlatformAdmin(actor)) {
    return;
  }

  const actorOrganizationId = getActorOrganizationId(actor);

  if (!actorOrganizationId || Number(targetUser.organization_id) !== Number(actorOrganizationId)) {
    throw createError("Acces refuse a cette organisation", 403);
  }
}

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    organizationId: user.organization_id,
    tenantId: user.tenant_id ?? user.tenantId ?? user.organization_id,
    mfaEnabled: user.mfa_enabled === 1 || user.mfa_enabled === "1" || user.mfa_enabled === true,
    createdAt: user.created_at,
    updatedAt: user.updated_at
  };
}

function buildAuthService({ authRepository, authProvider, refreshTokens }) {
  return {
    async register(payload) {
      validate(registerSchema, payload);

      throw createError(
        "Inscription publique indisponible tant que l'onboarding multi-tenant n'est pas defini",
        403
      );
    },

/**
 * Crée un nouvel enregistrement dans le module Auth.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Auth.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createUser(payload, actor, executor) {
      const input = validate(manageCreateUserSchema, payload);
      const role = assertCanAssignRole(actor, input.role);
      const existingUser = await authRepository.findByEmail(input.email, executor);

      if (existingUser) {
        throw createError("Un utilisateur existe deja avec cet email", 409);
      }

      const passwordHash = await authProvider.hashPassword(input.password);
      const user = await authRepository.create(
        {
          full_name: input.fullName,
          email: input.email.toLowerCase(),
          password_hash: passwordHash,
          role,
          organization_id: getActorOrganizationId(actor),
          tenant_id: getActorTenantId(actor)
        },
        executor
      );

      return sanitizeUser(user);
    },

    async login(payload, context = {}) {
      const input = validate(loginSchema, payload);
      const user = await authRepository.findByEmail(input.email);

      if (!user) {
        throw createError("Identifiants invalides", 401);
      }

      const isValid = await authProvider.verifyPassword(input.password, user.password_hash);
      if (!isValid) {
        throw createError("Identifiants invalides", 401);
      }

      if (user.mfa_enabled) {
        if (!input.mfaCode) {
          throw createError("Code MFA requis", 401, { code: "MFA_REQUIRED" }, "MFA_REQUIRED");
        }

        if (!verifyTotp(user.mfa_secret, input.mfaCode)) {
          throw createError("Code MFA invalide", 401, null, "MFA_INVALID");
        }
      }

      const refreshToken = await refreshTokens.create(user, {
        userAgent: context.userAgent,
        ip: context.ip
      });

      return {
        token: authProvider.signAccessToken(buildTokenPayload(user)),
        refreshToken,
        user: sanitizeUser(user)
      };
    },

    async refreshToken(payload, context = {}) {
      const input = validate(refreshTokenSchema, payload);
      const refreshTokenRecord = await refreshTokens.verify(input.refreshToken);

      if (!refreshTokenRecord) {
        throw createError("Refresh token invalide ou expire", 401);
      }

      const user = await authRepository.findById(refreshTokenRecord.user_id);
      if (!user) {
        throw createError("Utilisateur introuvable", 404);
      }

      // Générer un nouveau refresh token et lier l'ancien à son remplaçant
      const newRefreshToken = await refreshTokens.create(user, {
        userAgent: context.userAgent,
        ip: context.ip
      });
      const newRefreshTokenId = await refreshTokens.getTokenId(newRefreshToken);
      await refreshTokens.revoke(input.refreshToken, "rotated", newRefreshTokenId);

      return {
        token: authProvider.signAccessToken(buildTokenPayload(user)),
        refreshToken: newRefreshToken,
        user: sanitizeUser(user)
      };
    },

    async logout(payload) {
      const input = validate(logoutSchema, payload);

      if (input.refreshToken) {
        await refreshTokens.revoke(input.refreshToken);
      }

      return { success: true };
    },

    async setupMfa(userId) {
      const user = await authRepository.findById(userId);

      if (!user) {
        throw createError("Utilisateur introuvable", 404);
      }

      const secret = generateSecret();
      await authRepository.updateMfa(userId, {
        mfa_secret: secret,
        mfa_enabled: false,
        mfa_enabled_at: null
      });

      return {
        secret,
        otpauthUri: buildOtpAuthUri({
          issuer: "SIGASP",
          accountName: user.email,
          secret
        })
      };
    },

    async verifyMfaSetup(userId, payload) {
      const input = validate(mfaVerifySchema, payload);
      const user = await authRepository.findById(userId);

      if (!user || !user.mfa_secret) {
        throw createError("Configuration MFA introuvable", 404);
      }

      if (!verifyTotp(user.mfa_secret, input.code)) {
        throw createError("Code MFA invalide", 401, null, "MFA_INVALID");
      }

      await authRepository.updateMfa(userId, {
        mfa_enabled: true,
        mfa_enabled_at: new Date()
      });

      return { success: true, mfaEnabled: true };
    },

    async disableMfa(userId, payload) {
      const input = validate(mfaDisableSchema, payload);
      const user = await authRepository.findById(userId);

      if (!user) {
        throw createError("Utilisateur introuvable", 404);
      }

      const isValidPassword = await authProvider.verifyPassword(input.password, user.password_hash);
      if (!isValidPassword) {
        throw createError("Identifiants invalides", 401);
      }

      if (user.mfa_enabled && !verifyTotp(user.mfa_secret, input.code)) {
        throw createError("Code MFA invalide", 401, null, "MFA_INVALID");
      }

      await authRepository.updateMfa(userId, {
        mfa_enabled: false,
        mfa_secret: null,
        mfa_enabled_at: null
      });

      return { success: true, mfaEnabled: false };
    },

    async logoutAll(userId) {
      await refreshTokens.revokeAllForUser(userId);
      return { success: true };
    },

    async profile(userId) {
      const user = await authRepository.findById(userId);

      if (!user) {
        throw createError("Utilisateur introuvable", 404);
      }

      return sanitizeUser(user);
    },

/**
 * Liste les enregistrements du module Auth.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Auth.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listUsers(actor) {
      const organizationId = isPlatformAdmin(actor) ? undefined : getActorOrganizationId(actor);
      return authRepository.list(organizationId).then((rows) => rows.map(sanitizeUser));
    },

/**
 * Met à jour un enregistrement existant du module Auth.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Auth.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async updateUser(id, payload, actor, executor) {
      const input = validate(updateUserSchema, payload);
      const user = await authRepository.findById(id, executor);

      if (!user) {
        throw createError("Utilisateur introuvable", 404);
      }

      ensureSameOrganization(user, actor);
      assertCanManageTargetRole(actor, user.role);

      if (input.role) {
        input.role = assertCanAssignRole(actor, input.role);
      }

      const [updatedUser] = await executor("users")
        .where({
          id,
          ...(isPlatformAdmin(actor) ? {} : { organization_id: getActorOrganizationId(actor) })
        })
        .update({
          ...(input.fullName ? { full_name: input.fullName } : {}),
          ...(input.email ? { email: input.email.toLowerCase() } : {}),
          ...(input.role ? { role: input.role } : {}),
          updated_at: executor.fn.now()
        })
        .returning(["id", "full_name", "email", "role", "organization_id", "created_at", "updated_at"]);

      return sanitizeUser(updatedUser);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Auth.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Auth.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async deleteUser(id, actor, executor) {
      const user = await authRepository.findById(id, executor);

      if (!user) {
        throw createError("Utilisateur introuvable", 404);
      }

      ensureSameOrganization(user, actor);

      if (Number(actor?.sub) === Number(id)) {
        throw createError("Suppression de son propre compte interdite", 400);
      }

      await authRepository.deleteById(
        id,
        isPlatformAdmin(actor) ? undefined : getActorOrganizationId(actor),
        executor
      );
      return { success: true };
    },

    async resetUserPassword(id, payload, actor, executor) {
      const input = validate(resetPasswordSchema, payload);
      const user = await authRepository.findById(id, executor);

      if (!user) {
        throw createError("Utilisateur introuvable", 404);
      }

      ensureSameOrganization(user, actor);

      const passwordHash = await authProvider.hashPassword(input.password);

      await executor("users")
        .where({
          id,
          ...(isPlatformAdmin(actor) ? {} : { organization_id: getActorOrganizationId(actor) })
        })
        .update({
          password_hash: passwordHash,
          updated_at: executor.fn.now()
        });

      return { success: true };
    }
  };
}

module.exports = buildAuthService;
