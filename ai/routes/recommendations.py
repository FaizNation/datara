"""Endpoint REST API rekomendasi click-item Reza Catering."""

from __future__ import annotations

import math

from flask import Blueprint, jsonify, request

try:
    from .. import config
    from ..services.recommender import get_recommender
except ImportError:  # dijalankan dari folder ai/
    import config
    from services.recommender import get_recommender


bp = Blueprint("recommendations", __name__, url_prefix="/api")


def _error(message: str, status: int = 400):
    return jsonify({"error": message}), status


def _parse_top_k(raw: object) -> int:
    if raw is None or raw == "":
        return config.DEFAULT_TOP_K
    if isinstance(raw, bool):
        raise ValueError("top_k harus berupa angka bulat")
    if isinstance(raw, float) and not raw.is_integer():
        raise ValueError("top_k harus berupa angka bulat")
    try:
        value = int(raw)
    except (TypeError, ValueError):
        raise ValueError("top_k harus berupa angka bulat") from None
    return max(config.MIN_TOP_K, min(config.MAX_TOP_K, value))


def _parse_decay(raw: object) -> float | None:
    if raw is None or raw == "":
        return None
    if isinstance(raw, bool):
        raise ValueError("decay harus berupa angka 0 < decay <= 1")
    try:
        value = float(raw)
    except (TypeError, ValueError):
        raise ValueError("decay harus berupa angka 0 < decay <= 1") from None
    if not math.isfinite(value) or not 0 < value <= 1:
        raise ValueError("decay harus berupa angka 0 < decay <= 1")
    return value


@bp.get("/health")
def health():
    rec = get_recommender()
    return jsonify(
        {
            "status": "ok",
            "total_items": rec.total_items,
            "weights": rec.weights,
            "metadata": rec.metadata,
        }
    )


@bp.get("/katalog")
def katalog():
    rec = get_recommender()
    q = (request.args.get("q") or "").strip().casefold()
    kategori = (request.args.get("kategori") or "").strip().casefold()
    kelompok = (request.args.get("kelompok") or "").strip().casefold()
    if kelompok == "semua":
        kelompok = ""

    raw_limit = request.args.get("limit", config.DEFAULT_KATALOG_LIMIT)
    try:
        limit = int(raw_limit)
    except (TypeError, ValueError):
        return _error("limit harus berupa angka bulat positif")
    if limit < 1:
        return _error("limit harus berupa angka bulat positif")

    items = rec.all_items()
    if q:
        items = [item for item in items if q in str(item["nama_item"]).casefold()]
    if kategori:
        items = [
            item
            for item in items
            if item["kategori"] is not None
            and str(item["kategori"]).casefold() == kategori
        ]
    if kelompok:
        items = [
            item
            for item in items
            if item["kelompok"] is not None
            and str(item["kelompok"]).casefold() == kelompok
        ]
    items = items[:limit]
    return jsonify({"total": len(items), "items": items})


def _parse_request() -> tuple[list[str], int, float | None]:
    if request.method == "POST":
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            raise ValueError("Body harus JSON object yang valid")

        clicked = payload.get("clicked_items", [])
        if clicked is None:
            clicked = []
        if not isinstance(clicked, list) or not all(isinstance(x, str) for x in clicked):
            raise ValueError("clicked_items harus berupa list string")

        top_k = _parse_top_k(payload.get("top_k"))
        decay = _parse_decay(payload.get("decay"))
        return clicked, top_k, decay

    clicked: list[str] = []
    for raw_item in request.args.getlist("item"):
        clicked.extend(part.strip() for part in raw_item.split(",") if part.strip())
    raw_clicked = request.args.get("clicked_items")
    if not clicked and raw_clicked:
        clicked = [part.strip() for part in raw_clicked.split(",") if part.strip()]

    top_k = _parse_top_k(request.args.get("top_k"))
    decay = _parse_decay(request.args.get("decay"))
    return clicked, top_k, decay


@bp.route("/recommendations", methods=["GET", "POST"])
def recommendations():
    try:
        clicked_items, top_k, decay = _parse_request()
    except ValueError as exc:
        return _error(str(exc))

    rec = get_recommender()
    result = rec.recommend(clicked_items=clicked_items, top_k=top_k, decay=decay)
    return jsonify(result)
