from fastapi import APIRouter
from pydantic import BaseModel
from decimal import Decimal
from uuid import UUID, uuid4
router=APIRouter(prefix="/stock-movements",tags=["inventory"])
class StockMovementCreate(BaseModel):
    item_id: UUID
    movement_type: str
    quantity: Decimal
_store=[]
@router.post("",status_code=201)
def create_movement(payload: StockMovementCreate):
    r={"movement_id":uuid4(),**payload.model_dump()}
    _store.append(r)
    return r
