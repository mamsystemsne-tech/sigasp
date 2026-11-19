'use strict';

const { hashPassword } = require('./password-hasher');
const { emailSchema, passwordSchema } = require('./auth.schemas');

async function bootstrapFirstAdmin(db, input) {
  const tenantCode = String(input.tenantCode || '').trim();
  const email = emailSchema.parse(input.email);
  const displayName = String(input.displayName || '').trim();
  const password = passwordSchema.parse(input.password);
  if (!tenantCode || tenantCode.length > 80) throw new TypeError('Tenant code invalide.');
  if (!displayName || displayName.length > 180) throw new TypeError('Nom affiché invalide.');

  const passwordHash = await hashPassword(password);
  return db.transaction(async (trx) => {
    const tenant = await trx('tenants')
      .where({ code: tenantCode, is_active: true })
      .forUpdate()
      .first(['id']);
    if (!tenant) throw new Error('Tenant actif introuvable.');

    await trx.raw("select set_config('app.tenant_id', ?, true)", [tenant.id]);
    const existing = await trx('users')
      .where({ tenant_id: tenant.id })
      .count({ total: '*' })
      .first();
    if (Number(existing.total) !== 0) {
      throw new Error('Le tenant possède déjà un utilisateur; le bootstrap initial est interdit.');
    }

    const [user] = await trx('users')
      .insert({
        tenant_id: tenant.id,
        email,
        password_hash: passwordHash,
        display_name: displayName,
      })
      .returning(['id', 'tenant_id', 'email', 'display_name']);
    await trx('user_roles').insert({
      tenant_id: tenant.id,
      user_id: user.id,
      role_code: 'ORG_ADMIN',
    });
    await trx('audit_logs').insert({
      tenant_id: tenant.id,
      actor_user_id: user.id,
      action: 'auth.bootstrap_admin.created',
      entity_type: 'user',
      entity_id: user.id,
      metadata: JSON.stringify({ role: 'ORG_ADMIN' }),
    });
    return user;
  });
}

module.exports = { bootstrapFirstAdmin };
