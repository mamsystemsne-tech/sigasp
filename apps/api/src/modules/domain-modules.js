const {StockModule}=require('./stock/stock.module'); const {TransfersModule}=require('./transfers/transfers.module');
const {WorkflowModule}=require('./workflow/workflow.module'); const {ProcurementModule}=require('./procurement/procurement.module');
const {LotsModule}=require('./lots/lots.module'); const {FinanceModule}=require('./finance/finance.module');
const {TriangulationModule}=require('./triangulation/triangulation.module'); const {OfflineModule}=require('./offline/offline.module');
const DomainModules=[StockModule,TransfersModule,WorkflowModule,ProcurementModule,LotsModule,FinanceModule,TriangulationModule,OfflineModule];
module.exports={DomainModules};
