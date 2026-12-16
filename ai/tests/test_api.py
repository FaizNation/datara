"""Unit test REST API rekomendasi click-item Reza Catering."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app  # noqa: E402


def _strict_json(response):
    return json.loads(
        response.data.decode("utf-8"),
        parse_constant=lambda value: pytest.fail(f"JSON invalid: {value}"),
    )


@pytest.fixture()
def client():
    app = create_app()
    app.config.update(TESTING=True)
    with app.test_client() as test_client:
        yield test_client


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "ok"
    assert data["total_items"] > 0
    assert data["weights"]["alpha"] == 0.15
    assert data["weights"]["beta"] == 0.75
    assert data["weights"]["gamma"] == 0.10
    assert data["weights"]["decay"] == 0.7


def test_katalog_filter_dan_limit(client):
    response = client.get("/api/katalog?q=paket&kategori=Nasi%20Box&limit=2")
    assert response.status_code == 200
    data = _strict_json(response)
    assert data["total"] == len(data["items"]) <= 2
    for item in data["items"]:
        assert "paket" in item["nama_item"].lower()
        assert item["kategori"] == "Nasi Box"
        assert set(item) == {"nama_item", "kategori", "harga_rp", "min_order"}

    assert client.get("/api/katalog?limit=abc").status_code == 400


def test_cold_start(client):
    response = client.post("/api/recommendations", json={"clicked_items": [], "top_k": 4})
    assert response.status_code == 200
    data = _strict_json(response)
    assert data["mode"] == "cold_start"
    assert data["clicked_items"] == []
    assert len(data["session_recommendations"]) == 4
    scores = [item["skor"] for item in data["session_recommendations"]]
    assert scores == sorted(scores, reverse=True)
    assert data["similar_items"] == []
    assert data["frequently_ordered_together"] == []


def test_cold_start_item_tidak_dikenal(client):
    response = client.post(
        "/api/recommendations", json={"clicked_items": ["Menu Tidak Ada"], "top_k": 3}
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["mode"] == "cold_start"
    assert len(data["session_recommendations"]) == 3


def test_satu_item(client):
    response = client.post(
        "/api/recommendations", json={"clicked_items": ["Ayam Goreng Laos"], "top_k": 5}
    )
    assert response.status_code == 200
    data = _strict_json(response)
    assert data["mode"] == "session_hybrid"
    assert data["clicked_items"] == ["Ayam Goreng Laos"]
    assert len(data["session_recommendations"]) == 5
    assert len(data["similar_items"]) == 5
    assert all(item["nama_item"] != "Ayam Goreng Laos" for item in data["session_recommendations"])
    assert all(item["kategori"] == "Aneka Ayam" for item in data["similar_items"])
    assert 0 < len(data["frequently_ordered_together"]) <= 4


def test_multi_item_session_hybrid(client):
    payload = {
        "clicked_items": ["Paket Ekonomis 2", "Batagor"],
        "top_k": 6,
        "decay": 0.7,
    }
    response = client.post("/api/recommendations", json=payload)
    assert response.status_code == 200
    data = _strict_json(response)
    assert data["mode"] == "session_hybrid"
    assert data["clicked_items"] == payload["clicked_items"]
    assert len(data["session_recommendations"]) == 6
    assert len(data["similar_items"]) == 6
    assert len(data["frequently_ordered_together"]) == 4

    clicked = {name.casefold() for name in payload["clicked_items"]}
    for key in (
        "session_recommendations",
        "similar_items",
        "frequently_ordered_together",
    ):
        assert all(item["nama_item"].casefold() not in clicked for item in data[key])
        scores = [item["skor"] for item in data[key]]
        assert scores == sorted(scores, reverse=True)
        for item in data[key]:
            assert set(item) == {
                "nama_item",
                "kategori",
                "harga_rp",
                "min_order",
                "skor",
            }


def test_item_kategori_nan(client):
    # Paket Ekonomis 1 dan Batagor sama-sama tidak punya sub_kategori.
    response = client.post(
        "/api/recommendations",
        json={"clicked_items": ["Paket Ekonomis 1"], "top_k": 4},
    )
    assert response.status_code == 200
    data = _strict_json(response)
    similar = data["similar_items"]
    assert len(similar) == 4
    assert all(item["kategori"] is None for item in similar)
    assert all(item["nama_item"] != "Paket Ekonomis 1" for item in similar)
    assert all(item["skor"] >= 0 for item in similar)


def test_get_recommendations(client):
    response = client.get("/api/recommendations?item=Paket%20Ekonomis%202,Batagor&top_k=3&decay=0.5")
    assert response.status_code == 200
    data = _strict_json(response)
    assert data["mode"] == "session_hybrid"
    assert data["clicked_items"] == ["Paket Ekonomis 2", "Batagor"]
    assert len(data["session_recommendations"]) == 3


def test_validasi_top_k_dibatasi(client):
    response = client.post(
        "/api/recommendations", json={"clicked_items": [], "top_k": 999}
    )
    assert response.status_code == 200
    assert len(response.get_json()["session_recommendations"]) == 20

    response = client.post(
        "/api/recommendations", json={"clicked_items": [], "top_k": 0}
    )
    assert response.status_code == 200
    assert len(response.get_json()["session_recommendations"]) == 1


def test_error_400(client):
    invalid_json = client.post(
        "/api/recommendations",
        data="{tidak valid",
        content_type="application/json",
    )
    assert invalid_json.status_code == 400
    assert "error" in invalid_json.get_json()

    for payload in (
        {"clicked_items": [], "top_k": "abc"},
        {"clicked_items": "bukan list"},
        {"clicked_items": [123]},
        {"clicked_items": [], "decay": 0},
        {"clicked_items": [], "decay": 1.5},
    ):
        response = client.post("/api/recommendations", json=payload)
        assert response.status_code == 400
        assert "error" in response.get_json()

    assert client.get("/api/recommendations?top_k=abc").status_code == 400
    assert client.get("/api/recommendations?decay=2").status_code == 400


def test_json_tanpa_nan(client):
    response = client.post(
        "/api/recommendations",
        json={"clicked_items": ["Paket Ekonomis 2", "Batagor"], "top_k": 20},
    )
    assert response.status_code == 200
    assert b"NaN" not in response.data
    _strict_json(response)
