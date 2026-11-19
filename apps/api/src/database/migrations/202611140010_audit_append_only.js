'use strict';

exports.up = async function up(knex) {
  await knex.raw(`
    CREATE FUNCTION reject_audit_log_mutation()
    RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'audit_logs is append-only'
        USING ERRCODE = '55000';
    END;
    $$
  `);

  await knex.raw(`
    CREATE TRIGGER audit_logs_reject_update_delete
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION reject_audit_log_mutation()
  `);

  await knex.raw(`
    CREATE TRIGGER audit_logs_reject_truncate
    BEFORE TRUNCATE ON audit_logs
    FOR EACH STATEMENT
    EXECUTE FUNCTION reject_audit_log_mutation()
  `);
};

exports.down = async function down(knex) {
  await knex.raw('DROP TRIGGER audit_logs_reject_truncate ON audit_logs');
  await knex.raw('DROP TRIGGER audit_logs_reject_update_delete ON audit_logs');
  await knex.raw('DROP FUNCTION reject_audit_log_mutation()');
};
