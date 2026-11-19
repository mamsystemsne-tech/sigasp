const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.join(__dirname, "..", "..", ".env") });

/**
 * Knex configuration for SIGASP.
 * Production uses PostgreSQL through DATABASE_URL.
 */
const commonMigrations = {
  directory: path.join(__dirname, "db", "migrations")
};

const commonSeeds = {
  directory: path.join(__dirname, "db", "seeds")
};

module.exports = {
  development: {
    client: "pg",
    connection:
      process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL ||
      `postgresql://sigasp_admin:${process.env.DB_PASSWORD || "change_me"}@localhost:5432/sigasp_main`,
    pool: {
      min: 0,
      max: 10
    },
    migrations: commonMigrations,
    seeds: commonSeeds
  },

  production: {
    client: "pg",
    connection: process.env.DATABASE_URL,
    pool: {
      min: 0,
      max: 10
    },
    migrations: commonMigrations,
    seeds: commonSeeds
  },

  staging: {
    client: "pg",
    connection: process.env.DATABASE_URL,
    pool: {
      min: 0,
      max: 10
    },
    migrations: commonMigrations
  },

  migration: {
    client: "pg",
    connection: process.env.MIGRATION_DATABASE_URL,
    pool: {
      min: 0,
      max: 2
    },
    migrations: commonMigrations
  },

  test: {
    client: "better-sqlite3",
    connection: {
      filename: ":memory:"
    },
    useNullAsDefault: true,
    migrations: commonMigrations,
    seeds: commonSeeds
  }
};
