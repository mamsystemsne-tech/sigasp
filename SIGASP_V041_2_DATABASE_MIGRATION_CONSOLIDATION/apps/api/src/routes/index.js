const r=require("express").Router();
r.use("/procurement",require("../modules/procurement/procurement.routes"));
r.use("/inventory",require("../modules/inventory/inventory.routes"));
r.use("/finance",require("../modules/finance/finance.routes"));
r.get("/",(_,s)=>s.json({name:"SIGASP API",version:"0.39.0"}));module.exports=r;
