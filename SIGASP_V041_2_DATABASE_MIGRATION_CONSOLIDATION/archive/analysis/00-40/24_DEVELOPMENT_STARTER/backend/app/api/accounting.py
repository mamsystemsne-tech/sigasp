from fastapi import APIRouter
router=APIRouter(prefix="/accounting",tags=["finance"])
@router.get("/entries")
def list_entries(): return []
@router.post("/events/{event_id}/post")
def post_event(event_id:str):
    return {"event_id":event_id,"status":"PENDING_ACCOUNTING_RULE"}
