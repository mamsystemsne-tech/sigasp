const r=require("express").Router(),db=require("../../infrastructure/database/knex"),s=require("./accounting.service");
r.get("/rules",async(_,x,n)=>{try{x.json(await s.listRules(db))}catch(e){n(e)}});
r.post("/events",async(q,x,n)=>{try{x.status(201).json(await s.postEvent(db,q.body))}catch(e){n(e)}});module.exports=r;
