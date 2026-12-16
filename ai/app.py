"""Entry point Flask API rekomendasi click-item Reza Catering."""

from __future__ import annotations

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

try:
    from . import config
    from .routes.recommendations import bp as recommendations_bp
    from .services.recommender import get_recommender
except ImportError:  # dijalankan dari folder ai/
    import config
    from routes.recommendations import bp as recommendations_bp
    from services.recommender import get_recommender


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app)
    app.register_blueprint(recommendations_bp)

    # Muat artefak satu kali saat startup, bukan per request.
    get_recommender()

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException):
        return (
            jsonify(
                {
                    "error": error.name,
                    "message": error.description,
                }
            ),
            error.code,
        )

    @app.errorhandler(Exception)
    def handle_error(error: Exception):
        app.logger.exception("Terjadi error tak terduga: %s", error)
        return jsonify({"error": "Internal Server Error", "message": str(error)}), 500

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host=config.HOST, port=config.PORT, debug=False)
