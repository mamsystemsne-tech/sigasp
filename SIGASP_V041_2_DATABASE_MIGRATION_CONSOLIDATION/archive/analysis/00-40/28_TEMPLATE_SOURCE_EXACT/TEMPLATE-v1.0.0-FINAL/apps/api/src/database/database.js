const knex = require("knex");
const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../../../.env") });

const password = process.env.DB_PASSWORD || (process.env.NODE_ENV === "production" ? (() => { throw new Error("DB_PASSWORD is required in production"); })() : "postgres");

const config = {
  client: process.env.DB_CLIENT || "pg",
  connection: process.env.DATABASE_URL || {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || "postgres",
    password,
    database: process.env.DB_NAME || "template"
  },
  pool: { min: 1, max: 10 },
  migrations: { tableName: "knex_migrations", directory: __dirname + "/migrations" }
};

const db = knex(config);
module.exports = { db };
