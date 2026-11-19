const r=require("express").Router(),db=require("../../infrastructure/database/knex"),pr=require("./procurement.service"),po=require("./purchase-order.service"),gr=require("./goods-receipt.service"),{auth,roles}=require("../../middleware/auth");
r.get("/purchase-requests",auth,async(_,x,n)=>{try{x.json(await pr.list(db))}catch(e){n(e)}});
r.post("/purchase-requests",auth,async(q,x,n)=>{try{x.status(201).json(await pr.createPurchaseRequest(db,q.body))}catch(e){n(e)}});
r.post("/purchase-requests/:id/transition",auth,roles("ADMIN","PROCUREMENT"),async(q,x,n)=>{try{x.json(await pr.transition(db,q.params.id,q.body.status))}catch(e){n(e)}});
r.post("/purchase-orders",auth,roles("ADMIN","PROCUREMENT"),async(q,x,n)=>{try{x.status(201).json(await po.create(db,{...q.body,actorId:q.user.sub}))}catch(e){n(e)}});
r.post("/purchase-orders/:id/submit",auth,roles("ADMIN","PROCUREMENT"),async(q,x,n)=>{try{x.json(await po.submit(db,q.params.id))}catch(e){n(e)}});
r.post("/goods-receipts",auth,roles("ADMIN","WAREHOUSE"),async(q,x,n)=>{try{x.status(201).json(await gr.receive(db,q.body))}catch(e){n(e)}});
module.exports=r;
