const {ValuationService}=require("../../src/modules/inventory/valuation.service");
describe("ValuationService",()=>{
 test("FIFO consumes oldest",()=>{
  const s=new ValuationService();
  const r=s.consume([{layer_id:"1",remaining_quantity:2,unit_cost:10,received_at:"2020-01-01"},
                     {layer_id:"2",remaining_quantity:5,unit_cost:12,received_at:"2020-02-01"}],3,"FIFO");
  expect(r.allocations[0].layerId).toBe("1");
  expect(r.allocations[0].quantity).toBe(2);
 });
 test("CUMP formula",()=>expect(new ValuationService().cump(100,50,10,5)).toBe(10));
});
