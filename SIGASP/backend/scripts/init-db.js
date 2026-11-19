const knexFactory = require("knex");
const config = require("../knexfile");

async function main() {
  const knex = knexFactory(config.development);

  try {
    await knex.migrate.latest();
    await knex.seed.run();
    console.log("SIGASP database initialized with latest product MSI schema and seed data.");
  } finally {
    await knex.destroy();
  }
}

main().catch((error) => {
  console.error("Database initialization failed.");
  console.error(error);
  process.exit(1);
});
