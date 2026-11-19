from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
router = APIRouter(prefix="/auth", tags=["auth"])
class LoginRequest(BaseModel):
    username: str
    password: str
@router.post("/login")
def login(payload: LoginRequest):
    if not payload.username or not payload.password:
        raise HTTPException(status_code=400, detail="Identifiants requis")
    return {"status":"authentication-not-production-ready"}
