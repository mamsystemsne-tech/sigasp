const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env"), override: true });
const connection = process.env.DATABASE_URL;
if (!connection) throw new Error("DATABASE_URL is required");

module.exports = {
  client: "pg",
  connection,
  migrations: { directory: path.join(__dirname, "migrations") },
  seeds: { directory: path.join(__dirname, "seeds") }
};
