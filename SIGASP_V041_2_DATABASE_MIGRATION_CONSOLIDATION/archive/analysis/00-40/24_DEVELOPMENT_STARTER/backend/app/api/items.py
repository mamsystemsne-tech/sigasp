from fastapi import APIRouter
from pydantic import BaseModel
from uuid import UUID, uuid4

router = APIRouter(prefix="/items", tags=["inventory"])

class ItemCreate(BaseModel):
    sku: str
    name: str
    stockable: bool = True

class ItemResponse(ItemCreate):
    item_id: UUID

_store: dict[UUID, ItemResponse] = {}

@router.get("", response_model=list[ItemResponse])
def list_items():
    return list(_store.values())

@router.post("", response_model=ItemResponse, status_code=201)
def create_item(payload: ItemCreate):
    item = ItemResponse(item_id=uuid4(), **payload.model_dump())
    _store[item.item_id] = item
    return item
