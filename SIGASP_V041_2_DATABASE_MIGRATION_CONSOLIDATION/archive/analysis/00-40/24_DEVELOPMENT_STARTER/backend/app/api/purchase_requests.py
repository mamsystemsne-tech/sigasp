from fastapi import APIRouter
from pydantic import BaseModel
from uuid import UUID, uuid4
router=APIRouter(prefix="/purchase-requests",tags=["procurement"])
class PurchaseRequestCreate(BaseModel):
    entity_id: UUID
    request_no: str
_store={}
@router.get("")
def list_purchase_requests(): return list(_store.values())
@router.post("",status_code=201)
def create_purchase_request(payload: PurchaseRequestCreate):
    i=uuid4()
    r={"request_id":i,**payload.model_dump(),"status":"DRAFT"}
    _store[i]=r
    return r
