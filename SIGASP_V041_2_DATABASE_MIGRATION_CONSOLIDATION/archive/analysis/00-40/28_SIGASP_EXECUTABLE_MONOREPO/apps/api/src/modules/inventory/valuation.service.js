class ValuationService{
 selectLayers(layers,method){
  const active=layers.filter(x=>Number(x.remaining_quantity)>0);
  if(method==="FEFO"){
   return [...active].sort((a,b)=>String(a.expiry_date||"9999-12-31").localeCompare(String(b.expiry_date||"9999-12-31"))||new Date(a.received_at)-new Date(b.received_at));
  }
  return [...active].sort((a,b)=>new Date(a.received_at)-new Date(b.received_at));
 }
 consume(layers,quantity,method="FIFO"){
  if(method==="CUMP") return {allocations:[],remaining:Number(quantity),method};
  let remaining=Number(quantity),allocations=[];
  for(const layer of this.selectLayers(layers,method)){
   if(remaining<=0) break;
   const available=Number(layer.remaining_quantity);
   const used=Math.min(available,remaining);
   allocations.push({layerId:layer.layer_id,quantity:used,unitCost:Number(layer.unit_cost)});
   remaining-=used;
  }
  if(remaining>0) throw new Error("Insufficient stock");
  return {allocations,remaining:0,method};
 }
 cump(initialValue,entryValue,initialQuantity,entryQuantity){
  const q=Number(initialQuantity)+Number(entryQuantity);
  if(q===0) return 0;
  return (Number(initialValue)+Number(entryValue))/q;
 }
}
module.exports={ValuationService};
