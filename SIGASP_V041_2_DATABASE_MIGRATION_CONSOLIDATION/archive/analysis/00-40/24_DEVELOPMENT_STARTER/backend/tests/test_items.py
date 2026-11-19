from fastapi.testclient import TestClient
from app.main import app

def test_create_item():
    client = TestClient(app)
    response = client.post("/api/v1/items", json={
        "sku": "TEST-001",
        "name": "Article test",
        "stockable": True
    })
    assert response.status_code == 201
    assert response.json()["sku"] == "TEST-001"
