const {Controller,Get,Post,Body}=require("@nestjs/common");
class AdministrationController {
 constructor() { this.records=[]; }
 list() { return this.records; }
 create(body) {
  const record={id:crypto.randomUUID(),...body,status:body.status||"DRAFT"};
  this.records.push(record); return record;
 }
}
Get("/api/v1/administration/users")(AdministrationController.prototype,"list",
 Object.getOwnPropertyDescriptor(AdministrationController.prototype,"list"));
Post("/api/v1/administration/users")(AdministrationController.prototype,"create",
 Object.getOwnPropertyDescriptor(AdministrationController.prototype,"create"));
Body()(AdministrationController.prototype,"create",0);
Controller()(AdministrationController);
module.exports={AdministrationController};
