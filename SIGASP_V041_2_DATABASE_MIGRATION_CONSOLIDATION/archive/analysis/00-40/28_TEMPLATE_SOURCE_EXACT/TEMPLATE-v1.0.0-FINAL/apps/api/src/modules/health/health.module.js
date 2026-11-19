const { Controller, Get, Module, Inject, Req, ServiceUnavailableException } = require("@nestjs/common");

class HealthController {
  constructor(db) { this.db = db; }
  check() { return { status: "ok", service: "template-api" }; }
  async ready() {
    if (!this.db) return { status: "unknown", service: "template-api" };
    try {
      await this.db.raw("select 1");
      return { status: "ready", service: "template-api", database: "ok" };
    } catch {
      throw new ServiceUnavailableException("database is unavailable");
    }
  }
}
Controller("health")(HealthController);
Get()(HealthController.prototype, "check", Object.getOwnPropertyDescriptor(HealthController.prototype, "check"));
Get("ready")(HealthController.prototype, "ready", Object.getOwnPropertyDescriptor(HealthController.prototype, "ready"));
Req()(HealthController.prototype, "ready", 0);
Inject("KNEX")(HealthController, undefined, 0);

class HealthModule {}
Module({ controllers: [HealthController] })(HealthModule);
module.exports = { HealthModule, HealthController };
