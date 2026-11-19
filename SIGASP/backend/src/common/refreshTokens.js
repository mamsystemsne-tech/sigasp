/**
 * Module utilitaire partagé : refreshTokens.js.
 *
 * Gère la génération, la validation et la révocation des refresh tokens,
 * en conservant le contexte multi-tenant si présent.
 */

const crypto = require('crypto');
const { setAppContext, clearAppContext } = require('./pgTenant');

function generateSecureToken(length = 64) {
  // Génère un jeton sécurisé et non prédictible pour les refresh tokens.
  return crypto.randomBytes(length).toString('hex');
}

function hashToken(token) {
  // Hache le token pour stockage sécurisé en base de données.
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function withRefreshTokenContext(executor, { tokenHash, tenantId, organizationId } = {}, callback) {
  // Applique le contexte tenant au niveau de la transaction avant d'exécuter
  // l'opération sur les refresh tokens.
  if (!executor) {
    return callback();
  }

  await setAppContext(executor, {
    refreshTokenHash: tokenHash,
    tenantId,
    organizationId
  });

  try {
    return await callback();
  } finally {
    await clearAppContext(executor);
  }
}

/**
 * Normalise les informations utilisateur pour le service de refresh token.
 *
 * @param {object|string|number} input Identité utilisateur ou objet.
 */
function normalizeUser(input) {
  if (typeof input === "object" && input !== null) {
    return {
      id: input.id,
      tenantId: input.tenant_id ?? input.tenantId ?? null,
      organizationId: input.organization_id ?? input.organizationId ?? null
    };
  }

  return {
    id: input,
    tenantId: null,
    organizationId: null
  };
}

function buildRefreshTokenService({ db, expiresInDays = 30 }) {
  return {
    async create(userInput, deviceInfo = {}) {
      const user = normalizeUser(userInput);
      const token = generateSecureToken();
      const hashedToken = hashToken(token);
      const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

      await withRefreshTokenContext(db, {
        tokenHash: hashedToken,
        tenantId: user.tenantId,
        organizationId: user.organizationId
      }, async () => {
        await db('refresh_tokens').insert({
          user_id: user.id,
          token_hash: hashedToken,
          device_info: JSON.stringify(deviceInfo),
          expires_at: expiresAt,
          created_at: new Date(),
          last_used_at: new Date(),
          tenant_id: user.tenantId,
          organization_id: user.organizationId
        });
      });

      return token;
    },

    async verify(token) {
      const hashedToken = hashToken(token);

      const refreshToken = await withRefreshTokenContext(db, { tokenHash: hashedToken }, async () =>
        db('refresh_tokens')
          .where({ token_hash: hashedToken })
          .first()
      );

      if (!refreshToken) {
        return null;
      }

      if (refreshToken.revoked) {
        await this.revokeAllForUser(refreshToken.user_id, 'refresh_reuse_detected', hashedToken);
        return null;
      }

      if (new Date(refreshToken.expires_at).getTime() <= Date.now()) {
        return null;
      }

      // Mettre à jour la dernière utilisation
      await withRefreshTokenContext(db, { tokenHash: hashedToken }, async () => {
        await db('refresh_tokens')
          .where({ id: refreshToken.id })
          .update({ last_used_at: new Date() });
      });

      return refreshToken;
    },

    async getTokenId(token) {
      const hashedToken = hashToken(token);
      const refreshToken = await withRefreshTokenContext(db, { tokenHash: hashedToken }, async () =>
        db('refresh_tokens')
          .where({ token_hash: hashedToken })
          .first('id')
      );
      return refreshToken?.id ?? null;
    },

    async revoke(token, reason = 'revoked', replacementTokenId = null) {
      const hashedToken = hashToken(token);
      const refreshToken = await withRefreshTokenContext(db, { tokenHash: hashedToken }, async () =>
        db('refresh_tokens')
          .where({ token_hash: hashedToken })
          .first()
      );

      await withRefreshTokenContext(db, { tokenHash: hashedToken }, async () => {
        const updatePayload = {
          revoked: true,
          revoked_at: new Date(),
          revoked_reason: reason
        };
        if (replacementTokenId !== null) {
          updatePayload.replaced_by_token_id = replacementTokenId;
        }

        await db('refresh_tokens')
          .where({ token_hash: hashedToken })
          .update(updatePayload);
      });

      return refreshToken || null;
    },

    async revokeAllForUser(userId, reason = 'revoked_all', tokenHash = null) {
      if (tokenHash) {
        await withRefreshTokenContext(db, { tokenHash }, async () => {
          await db('refresh_tokens')
            .where({ user_id: userId })
            .update({ revoked: true, revoked_at: new Date(), revoked_reason: reason });
        });
        return;
      }

      await db('refresh_tokens')
        .where({ user_id: userId })
        .update({ revoked: true, revoked_at: new Date(), revoked_reason: reason });
    },

    async cleanupExpired() {
      await db('refresh_tokens')
        .where('expires_at', '<', new Date())
        .del();
    },

    async getActiveTokensForUser(userId) {
      return db('refresh_tokens')
        .where({ user_id: userId, revoked: false })
        .where('expires_at', '>', new Date())
        .select('id', 'device_info', 'created_at', 'last_used_at', 'expires_at')
        .orderBy('created_at', 'desc');
    }
  };
}

module.exports = buildRefreshTokenService;
