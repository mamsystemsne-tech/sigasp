#!/bin/sh
set -eu

: "${DATABASE_USER:?DATABASE_USER is required for the runtime role}"
: "${DATABASE_PASSWORD:?DATABASE_PASSWORD is required for the runtime role}"
: "${MIGRATION_DATABASE_USER:?MIGRATION_DATABASE_USER is required}"
: "${MIGRATION_DATABASE_PASSWORD:?MIGRATION_DATABASE_PASSWORD is required}"
: "${POSTGRES_USER:?POSTGRES_USER must be the bootstrap role}"

if [ "${NODE_ENV:-development}" = "production" ]; then
  validate_secret() {
    secret_name=$1
    secret_value=$2
    if [ "${#secret_value}" -lt 32 ] || printf '%s' "$secret_value" | grep -qi 'CHANGE_ME'; then
      echo "$secret_name must be a non-placeholder secret with at least 32 bytes in production." >&2
      exit 1
    fi
  }

  validate_secret POSTGRES_PASSWORD "${POSTGRES_PASSWORD:-}"
  validate_secret DATABASE_PASSWORD "$DATABASE_PASSWORD"
  validate_secret MIGRATION_DATABASE_PASSWORD "$MIGRATION_DATABASE_PASSWORD"

  if [ "$POSTGRES_PASSWORD" = "$DATABASE_PASSWORD" ] ||
     [ "$POSTGRES_PASSWORD" = "$MIGRATION_DATABASE_PASSWORD" ] ||
     [ "$DATABASE_PASSWORD" = "$MIGRATION_DATABASE_PASSWORD" ]; then
    echo "Bootstrap, runtime and migration database passwords must be distinct in production." >&2
    exit 1
  fi
fi

if [ "$DATABASE_USER" = "$MIGRATION_DATABASE_USER" ] ||
   [ "$DATABASE_USER" = "$POSTGRES_USER" ] ||
   [ "$MIGRATION_DATABASE_USER" = "$POSTGRES_USER" ]; then
  echo "Bootstrap, runtime and migration database roles must be distinct." >&2
  exit 1
fi

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set=database_name="$POSTGRES_DB" \
  --set=runtime_user="$DATABASE_USER" \
  --set=runtime_password="$DATABASE_PASSWORD" \
  --set=migration_user="$MIGRATION_DATABASE_USER" \
  --set=migration_password="$MIGRATION_DATABASE_PASSWORD" \
  --file=/opt/sigasp/create-application-roles.sql
