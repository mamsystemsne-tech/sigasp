from fastapi import APIRouter
router=APIRouter(prefix="/workflow",tags=["workflow"])
@router.get("/tasks")
def list_tasks(): return []
@router.post("/tasks/{task_id}/approve")
def approve_task(task_id:str): return {"task_id":task_id,"status":"APPROVED"}
