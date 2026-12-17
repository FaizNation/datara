"""Bangun indeks FAISS untuk chatbot RAG Reza Catering.

Jalankan sekali dari root repo:
    python ai/scripts/build_rag_index.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

AI_DIR = Path(__file__).resolve().parents[1]
if str(AI_DIR) not in sys.path:
    sys.path.insert(0, str(AI_DIR))

import config  # noqa: E402

FAQ_DOCS = [
    {
        "id": "faq-jam-operasional",
        "type": "faq",
        "title": "FAQ Jam Operasional",
        "text": (
            "FAQ Reza Catering Surabaya - Jam Operasional. "
            "Kantor dan admin Reza Catering melayani konsultasi pesanan pada hari "
            "Senin sampai Sabtu pukul 08.00-20.00 WIB dan Minggu pukul 09.00-17.00 WIB. "
            "Pesan WhatsApp di luar jam tersebut akan dibalas pada jam operasional berikutnya."
        ),
    },
    {
        "id": "faq-cara-pemesanan",
        "type": "faq",
        "title": "FAQ Cara Pemesanan",
        "text": (
            "FAQ Reza Catering Surabaya - Cara Pemesanan. "
            "Pemesanan dilakukan melalui WhatsApp admin Reza Catering. Kirimkan tanggal acara, "
            "jenis acara, jumlah tamu, paket atau menu yang diminati, serta alamat pengiriman. "
            "Admin akan mengecek ketersediaan, menghitung total, lalu mengirim konfirmasi dan "
            "instruksi pembayaran DP."
        ),
    },
    {
        "id": "faq-minimal-pemesanan",
        "type": "faq",
        "title": "FAQ Minimal Pemesanan",
        "text": (
            "FAQ Reza Catering Surabaya - Minimal Pemesanan. "
            "Minimal pemesanan mengikuti jenis menu: paket prasmanan umumnya minimal 150 pax, "
            "paket nasi box minimal 100 box, dan menu joglo atau menu pilihan biasanya minimal "
            "100 porsi. Minimum order setiap menu juga tercantum pada katalog. Untuk jumlah "
            "khusus, silakan konsultasikan dengan admin."
        ),
    },
    {
        "id": "faq-kebijakan-h7-kuota",
        "type": "faq",
        "title": "FAQ Pemesanan H-7 dan Kuota Harian",
        "text": (
            "FAQ Reza Catering Surabaya - Pemesanan H-7 dan Kuota Penuh. "
            "Pemesanan sebaiknya dikonfirmasi paling lambat H-7 sebelum acara agar bahan dan "
            "jadwal produksi dapat disiapkan. Kuota harian terbatas; jika tanggal yang diminta "
            "sudah penuh, admin akan menawarkan tanggal alternatif atau menu pengganti yang "
            "tersedia. Pemesanan mendadak tetap dapat ditanyakan, tetapi bergantung pada kuota."
        ),
    },
    {
        "id": "faq-area-layanan",
        "type": "faq",
        "title": "FAQ Area Layanan",
        "text": (
            "FAQ Reza Catering Surabaya - Area Layanan. "
            "Reza Catering melayani area Surabaya dan sekitarnya, termasuk Sidoarjo dan Gresik. "
            "Pengiriman ke luar area tersebut dapat dipertimbangkan dengan biaya transportasi "
            "tambahan sesuai jarak dan jumlah pesanan. Konfirmasikan alamat lengkap kepada admin "
            "untuk mendapatkan estimasi biaya pengiriman."
        ),
    },
    {
        "id": "faq-pembayaran-dp",
        "type": "faq",
        "title": "FAQ Pembayaran dan DP",
        "text": (
            "FAQ Reza Catering Surabaya - Pembayaran dan DP. "
            "Pesanan dikonfirmasi setelah pembayaran uang muka (DP). Sisa pembayaran dilunasi "
            "sesuai kesepakatan dengan admin, umumnya sebelum atau pada hari acara. Simpan bukti "
            "transfer dan konfirmasikan kembali kepada admin agar pesanan tercatat dengan benar."
        ),
    },
    {
        "id": "faq-perubahan-pesanan",
        "type": "faq",
        "title": "FAQ Perubahan dan Pembatalan Pesanan",
        "text": (
            "FAQ Reza Catering Surabaya - Perubahan dan Pembatalan. "
            "Perubahan jumlah porsi atau menu sebaiknya disampaikan sesegera mungkin dan paling "
            "lambat sebelum jadwal produksi dimulai. Pembatalan atau perubahan mendekati hari "
            "acara dapat memengaruhi biaya yang sudah diproses. Hubungi admin untuk membahas "
            "kebijakan yang berlaku pada pesanan Anda."
        ),
    },
]


def _clean(value: object) -> str:
    if value is None:
        return ""
    try:
        if pd.isna(value):
            return ""
    except (TypeError, ValueError):
        pass
    text = str(value).strip()
    return "" if text.lower() == "nan" else text


def _format_rupiah(value: object) -> str:
    text = _clean(value)
    if not text:
        return ""
    try:
        number = float(text)
    except ValueError:
        return text
    if not number.is_integer():
        return f"Rp {number:,.0f}".replace(",", ".")
    return f"Rp {int(number):,}".replace(",", ".")


def _format_min_order(value: object) -> str:
    text = _clean(value)
    if not text:
        return ""
    try:
        number = float(text)
    except ValueError:
        return text
    if number.is_integer():
        return f"{int(number)} porsi"
    return f"{number:g} porsi"


def _load_catalog() -> pd.DataFrame:
    csv_path = config.KATALOG_CSV_PATH
    if csv_path.exists():
        return pd.read_csv(csv_path)

    data = joblib.load(config.resolve_artifact_path())
    return pd.DataFrame(data["katalog"])


def _menu_documents(katalog: pd.DataFrame) -> list[dict]:
    documents: list[dict] = []
    for position, row in katalog.iterrows():
        nama = _clean(row.get("nama_item"))
        if not nama:
            continue

        kelompok = _clean(row.get("kelompok"))
        sub_kategori = _clean(row.get("sub_kategori"))
        kategori_parts = [part for part in (kelompok, sub_kategori) if part]
        kategori = " / ".join(dict.fromkeys(kategori_parts)) or "Menu Reza Catering"
        harga = _format_rupiah(row.get("harga_rp", row.get("harga")))
        min_order = _format_min_order(row.get("min_order"))
        satuan = _clean(row.get("satuan"))
        deskripsi = _clean(row.get("deskripsi")) or f"{nama} dari kategori {kategori}."
        kata_kunci = _clean(row.get("kata_kunci"))
        isi_paket = _clean(row.get("isi_paket"))

        lines = [
            f"Menu: {nama}",
            f"Kategori: {kategori}",
            f"Harga: {harga or 'Hubungi Admin'}",
            f"Minimum order: {min_order or 'Fleksibel'}",
            f"Satuan: {satuan or 'porsi'}",
            f"Deskripsi: {deskripsi}",
        ]
        if isi_paket:
            lines.append(f"Isi paket: {isi_paket}")
        if kata_kunci:
            lines.append(f"Kata kunci: {kata_kunci}")

        documents.append(
            {
                "id": f"menu-{position}",
                "type": "menu",
                "title": nama,
                "nama_item": nama,
                "kategori": kategori,
                "text": "\n".join(lines),
            }
        )
    return documents


def _embed_documents(texts: list[str]) -> np.ndarray:
    from sentence_transformers import SentenceTransformer

    model = SentenceTransformer(config.RAG_EMBED_MODEL)
    matrix = model.encode(
        texts,
        batch_size=config.RAG_EMBED_BATCH_SIZE,
        normalize_embeddings=True,
        convert_to_numpy=True,
        show_progress_bar=True,
    )
    return np.ascontiguousarray(matrix.astype(np.float32))


def main() -> None:
    import faiss

    katalog = _load_catalog()
    documents = _menu_documents(katalog) + FAQ_DOCS
    texts = [document["text"] for document in documents]

    print(f"Menyiapkan {len(documents)} dokumen ({len(documents) - len(FAQ_DOCS)} menu + {len(FAQ_DOCS)} FAQ)...")
    print(f"Embedding lokal dengan {config.RAG_EMBED_MODEL}...")
    vectors = _embed_documents(texts)
    print(f"Embedding selesai: {vectors.shape[0]} vektor, dimensi {vectors.shape[1]}.")

    index = faiss.IndexFlatIP(vectors.shape[1])
    index.add(vectors)

    config.RAG_INDEX_PATH.parent.mkdir(parents=True, exist_ok=True)
    config.RAG_DOCS_PATH.parent.mkdir(parents=True, exist_ok=True)
    faiss.write_index(index, str(config.RAG_INDEX_PATH))
    with config.RAG_DOCS_PATH.open("w", encoding="utf-8") as handle:
        json.dump(documents, handle, ensure_ascii=False, indent=2)

    print(f"Indeks FAISS disimpan di: {config.RAG_INDEX_PATH}")
    print(f"Metadata dokumen disimpan di: {config.RAG_DOCS_PATH}")


if __name__ == "__main__":
    main()
