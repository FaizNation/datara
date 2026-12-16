"""Konfigurasi service rekomendasi click-item Reza Catering."""

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

ARTIFACT_PATH = BASE_DIR / "artifacts" / "recommender_click_item.joblib"
FALLBACK_ARTIFACT_PATH = (
    BASE_DIR.parent
    / "data-science"
    / "artifacts_rekomendasi"
    / "recommender_click_item.joblib"
)
# Opsional: sumber harga jika artefak belum menyimpan kolom harga.
KATALOG_CSV_PATH = BASE_DIR.parent / "data-science" / "katalog_menu" / "katalog_menu.csv"

HOST = "0.0.0.0"
PORT = 5000

# Bobot default model hybrid.
ALPHA = 0.15
BETA = 0.75
GAMMA = 0.10
DECAY = 0.7

DEFAULT_TOP_K = 6
MIN_TOP_K = 1
MAX_TOP_K = 20
DEFAULT_KATALOG_LIMIT = 50


def resolve_artifact_path() -> Path:
    """Pilih artefak di ai/artifacts, fallback ke artefak data-science."""
    if ARTIFACT_PATH.exists():
        return ARTIFACT_PATH
    if FALLBACK_ARTIFACT_PATH.exists():
        return FALLBACK_ARTIFACT_PATH
    raise FileNotFoundError(
        f"Artefak tidak ditemukan di {ARTIFACT_PATH} maupun {FALLBACK_ARTIFACT_PATH}"
    )
