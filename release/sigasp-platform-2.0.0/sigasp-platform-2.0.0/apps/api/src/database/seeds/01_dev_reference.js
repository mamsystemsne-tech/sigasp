exports.seed=async function(knex){
 if(process.env.NODE_ENV==='production') throw new Error('Seeds de démonstration interdits en production');
 const code='SIGASP-DEV'; const exists=await knex('tenants').where({code}).first('id');
 if(!exists) await knex('tenants').insert({code,name:'SIGASP — environnement de développement'});
};
