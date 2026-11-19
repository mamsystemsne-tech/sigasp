const app = require("../src/app");

async function main() {
  await app.ready();

  try {
    const healthResponse = await app.inject({
      method: "GET",
      url: "/health"
    });

    if (healthResponse.statusCode !== 200) {
      throw new Error(`Healthcheck failed with status ${healthResponse.statusCode}`);
    }

    const statusResponse = await app.inject({
      method: "GET",
      url: "/status"
    });

    if (statusResponse.statusCode !== 200) {
      throw new Error(`Status endpoint failed with status ${statusResponse.statusCode}`);
    }

    console.log("API quality checks passed.");
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error("API quality checks failed.");
  console.error(error);
  process.exit(1);
});
