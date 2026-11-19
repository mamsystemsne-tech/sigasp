const {DomainModules}=require('../src/modules/domain-modules');
describe('domain modules',()=>{it('expose les huit domaines SIGASP',()=>expect(DomainModules).toHaveLength(8));});
