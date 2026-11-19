const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env"), override: true });

const connection = process.env.DATABASE_URL || {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "template"
};

module.exports = {
  development: { client: "pg", connection, migrations: { directory: "./src/database/migrations" }, seeds: { directory: "./src/database/seeds" } },
  test: { client: "pg", connection, migrations: { directory: "./src/database/migrations" } }
};
