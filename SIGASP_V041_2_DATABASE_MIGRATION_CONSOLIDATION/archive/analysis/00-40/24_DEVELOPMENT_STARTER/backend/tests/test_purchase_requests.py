from fastapi.testclient import TestClient
from app.main import app
from uuid import uuid4
def test_create_purchase_request():
 c=TestClient(app)
 r=c.post("/api/v1/purchase-requests",json={"entity_id":str(uuid4()),"request_no":"DA-0001"})
 assert r.status_code==201
 assert r.json()["status"]=="DRAFT"
