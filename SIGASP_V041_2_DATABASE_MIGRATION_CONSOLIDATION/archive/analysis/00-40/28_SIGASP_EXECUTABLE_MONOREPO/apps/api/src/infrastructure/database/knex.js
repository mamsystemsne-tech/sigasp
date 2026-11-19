const knex=require("knex");

const database=knex({
 client:"pg",
 connection:process.env.DATABASE_URL,
 pool:{min:2,max:10},
 migrations:{tableName:"knex_migrations",directory:"./migrations"}
});

module.exports={database};
