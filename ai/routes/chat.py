"""Endpoint chatbot RAG Reza Catering."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

try:
    from .. import config
    from ..services.rag_chatbot import (
        ChatbotUnavailable,
        ChatbotUpstreamError,
        get_chatbot,
    )
except ImportError:  # dijalankan dari folder ai/
    import config
    from services.rag_chatbot import (
        ChatbotUnavailable,
        ChatbotUpstreamError,
        get_chatbot,
    )


bp = Blueprint("chat", __name__, url_prefix="/api")


def _error(code: str, message: str, status: int):
    return jsonify({"error": code, "message": message}), status


@bp.post("/chat")
def chat():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return _error("invalid_json", "Body harus berupa JSON object yang valid.", 400)

    message = payload.get("message")
    if not isinstance(message, str) or not message.strip():
        return _error("invalid_message", "Pesan wajib diisi.", 400)
    message = message.strip()
    if len(message) > config.CHAT_MAX_MESSAGE_LENGTH:
        return _error(
            "message_too_long",
            f"Pesan maksimal {config.CHAT_MAX_MESSAGE_LENGTH} karakter.",
            400,
        )

    history = payload.get("history", [])
    if history is None:
        history = []
    if not isinstance(history, list) or not all(
        isinstance(item, dict) for item in history
    ):
        return _error(
            "invalid_history",
            "history harus berupa list pesan dengan role dan content.",
            400,
        )

    clicked_items = payload.get("clicked_items", [])
    if clicked_items is None:
        clicked_items = []
    if not isinstance(clicked_items, list) or not all(
        isinstance(item, str) for item in clicked_items
    ):
        return _error(
            "invalid_clicked_items",
            "clicked_items harus berupa list string.",
            400,
        )

    try:
        result = get_chatbot().chat(
            message=message,
            history=history,
            clicked_items=clicked_items,
        )
        return jsonify(result)
    except ChatbotUnavailable:
        return _error(
            "chat_unavailable",
            "Layanan chat belum siap. Pastikan kredensial Gemini (Vertex AI atau "
            "GEMINI_API_KEY) dan indeks RAG sudah dikonfigurasi.",
            503,
        )
    except ChatbotUpstreamError as exc:
        return _error("chat_upstream_error", str(exc), 503)
    except ValueError as exc:
        return _error("invalid_message", str(exc), 400)
    except Exception:
        return _error(
            "chat_internal_error",
            "Terjadi kendala saat memproses pesan. Silakan coba lagi.",
            500,
        )
