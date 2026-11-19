const path=require("path");
const url=process.env.DATABASE_URL;
if(!url) throw new Error("DATABASE_URL is required");
module.exports={
 client:"pg",
 connection:url,
 migrations:{directory:path.join(__dirname,"migrations")},
 seeds:{directory:path.join(__dirname,"seeds")}
};
