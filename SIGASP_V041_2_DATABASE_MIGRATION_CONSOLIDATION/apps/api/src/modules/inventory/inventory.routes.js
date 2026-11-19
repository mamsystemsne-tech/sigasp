const r=require("express").Router(),db=require("../../infrastructure/database/knex"),s=require("./inventory.service"),c=require("./cump.service"),{auth,roles}=require("../../middleware/auth");
r.post("/receive",auth,roles("ADMIN","WAREHOUSE"),async(q,x,n)=>{try{x.status(201).json(await s.receive(db,q.body))}catch(e){n(e)}});
r.post("/issue",auth,roles("ADMIN","WAREHOUSE"),async(q,x,n)=>{try{x.json(await s.issue(db,q.body))}catch(e){n(e)}});
r.get("/:sku/cump",auth,async(q,x,n)=>{try{x.json(await c.calculate(db,q.params.sku))}catch(e){n(e)}});
r.get("/:sku",auth,async(q,x,n)=>{try{x.json(await s.stock(db,q.params.sku))}catch(e){n(e)}});module.exports=r;
