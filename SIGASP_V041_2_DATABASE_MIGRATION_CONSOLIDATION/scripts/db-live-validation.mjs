#!/usr/bin/env node
/**
 * SIGASP V041.4 — PostgreSQL live validation.
 * Fails/blocks when DATABASE_URL or PostgreSQL is unavailable.
 */
import fs from "node:fs";
import path from "node:path";
const root=process.cwd(), dir=path.join(root,"reports","v041.4");
fs.mkdirSync(dir,{recursive:true});
const url=process.env.DATABASE_URL||"";
const report={phase:"V041.4",timestamp:new Date().toISOString(),database_url_configured:Boolean(url),status:"BLOCKED",checks:[]};
if(!url) report.checks.push({id:"PG-CONNECT",status:"BLOCKED",reason:"DATABASE_URL is not configured"});
else try {
  const pg=await import("pg"); const Client=pg.default?.Client||pg.Client;
  const c=new Client({connectionString:url}); await c.connect();
  const r=await c.query("select current_database() database, version()");
  report.checks.push({id:"PG-CONNECT",status:"PASS",database:r.rows[0]?.database,version:r.rows[0]?.version});
  await c.end(); report.status="PASS";
} catch(e) { report.checks.push({id:"PG-CONNECT",status:"BLOCKED",reason:String(e?.message||e)}); }
fs.writeFileSync(path.join(dir,"POSTGRESQL_LIVE_VALIDATION.json"),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
process.exit(report.status==="PASS"?0:2);
