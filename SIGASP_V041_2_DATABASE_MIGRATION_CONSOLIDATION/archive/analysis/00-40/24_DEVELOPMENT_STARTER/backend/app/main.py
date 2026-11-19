from fastapi import FastAPI
from app.api.health import router as health_router
from app.api.items import router as items_router
from app.api.auth import router as auth_router
from app.api.purchase_requests import router as purchase_requests_router
from app.api.stock_movements import router as stock_movements_router
from app.api.workflow import router as workflow_router
from app.api.accounting import router as accounting_router
app=FastAPI(title="SIGASP API",version="0.26.0")
for r in [health_router,items_router,auth_router,purchase_requests_router,
          stock_movements_router,workflow_router,accounting_router]:
    app.include_router(r,prefix="/api/v1")
