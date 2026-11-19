const { AuthService } = require("../src/common/auth.service");
const { AuthController } = require("../src/modules/auth/auth.module");

const enabled = process.env.RUN_DB_INTEGRATION === "true";
(enabled ? describe : describe.skip)("auth + PostgreSQL integration", () => {
  const { db } = require("../src/database/database");
  const auth = new AuthService(db);
  const repo = { findByEmail: value => db("users").where({ email: value }).first(), create: row => db("users").insert(row).returning("*").then(rows => rows[0]) };
  const controller = new AuthController(repo, auth);
  const email = `integration-${Date.now()}@example.test`;
  afterAll(async () => { await db("users").where({ email }).del(); await db.destroy(); });
  it("creates, authenticates, resolves, then invalidates a server session", async () => {
    const created = await controller.signup({ name: "Integration User", email, password: "integration-password" });
    const request = { headers: { authorization: `Bearer ${created.token}` } };
    await expect(controller.current(request)).resolves.toMatchObject({ email });
    await expect(controller.logout(request)).resolves.toEqual({ success: true });
    await expect(controller.current(request)).rejects.toMatchObject({ status: 401 });
  });
});
