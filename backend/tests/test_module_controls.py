import asyncio
from io import BytesIO
from fastapi import UploadFile
from app.api.v1 import ingestion, analytics, innovation_roadmap


def test_schema_mapping_and_warehouse_retry(test_db, tmp_path, monkeypatch):
    monkeypatch.setattr(ingestion, "UPLOAD_DIR", str(tmp_path))
    data = b"words,stars,product,date,category\nVery clear display,5,Phone,2024-01-01,Phones\n"
    file = UploadFile(BytesIO(data), filename="sample.csv")
    dataset = asyncio.run(ingestion.upload_dataset(file, "Demo", False, test_db))
    key = dataset["id"]
    preview = ingestion.preview_dataset(key, 50, test_db)
    mapping = {**preview["mapping"], "review_text": "words"}
    assert ingestion.validate_mapping(key, mapping, test_db)["passed"] == 1
    assert ingestion.load_to_warehouse(key, test_db)["loaded_count"] == 1
    assert ingestion.load_to_warehouse(key, test_db)["loaded_count"] == 0
    result = analytics.get_olap_query(key, "product", "review_count", "Phones", test_db)
    assert result["data"][0]["value"] == 1
    scenario = {"dataset_id": key, "name": "Display", "improvements": [{"aspect_name": "display", "effort_estimate": 4}]}
    saved = innovation_roadmap.run_roadmap_simulation_frontend(scenario, test_db)
    assert saved["effort_estimates"] == {"display": 4}
    assert len(innovation_roadmap.list_roadmap_scenarios_frontend(key, test_db)) == 1
