exports.seed = async function(knex) {
  await knex("purchase_requests").del();
  await knex("users").del();
  await knex("users").insert({
    username: "admin",
    password_hash: "CHANGE_ON_FIRST_DEPLOYMENT",
    active: true
  });
};
