# AI Service — Rekomendasi Click-Item Reza Catering

REST API Flask untuk rekomendasi item berdasarkan klik pengguna (session-based hybrid, content-based, dan co-occurrence). Artefak model `recommender_click_item.joblib` dimuat satu kali saat startup.

## Struktur

```
ai/
├── app.py                      # Entry point Flask (CORS, blueprint, error handler JSON)
├── config.py                   # Path artefak, port, bobot default
├── routes/
│   └── recommendations.py      # Blueprint /api/health, /api/katalog, /api/recommendations
├── services/
│   └── recommender.py          # ClickItemRecommender + singleton
├── artifacts/
│   └── recommender_click_item.joblib
├── tests/
│   └── test_api.py
├── requirements.txt
└── README.md
```

Jika `ai/artifacts/recommender_click_item.joblib` belum ada, service otomatis memakai fallback `../data-science/artifacts_rekomendasi/recommender_click_item.joblib`.

## Menjalankan Lokal

```bash
cd ai
python -m pip install -r requirements.txt
python app.py
```

Service berjalan di `http://localhost:5000`.

Mode development dari root repo:

```bash
python ai/app.py
```

## Menjalankan Test

Dari root repo:

```bash
pytest ai/tests/test_api.py
```

## Menjalankan Produksi (Gunicorn)

```bash
cd ai
gunicorn -w 2 -b 0.0.0.0:5000 app:app
```

## Konfigurasi

Default di `config.py`:

- `PORT = 5000`
- `ALPHA = 0.15` (bobot content similarity)
- `BETA = 0.75` (bobot co-occurrence similarity)
- `GAMMA = 0.10` (bobot popularitas)
- `DECAY = 0.7` (recency decay untuk klik berurutan)

## Contoh cURL

### Health check

```bash
curl "http://localhost:5000/api/health"
```

Response:

```json
{
  "status": "ok",
  "total_items": 166,
  "weights": {
    "alpha": 0.15,
    "beta": 0.75,
    "gamma": 0.1,
    "decay": 0.7
  }
}
```

### Katalog

```bash
curl "http://localhost:5000/api/katalog?q=paket&kategori=Nasi%20Box&limit=5"
```

Response:

```json
{
  "total": 2,
  "items": [
    {
      "nama_item": "Nasi Box Paket Hemat",
      "kategori": "Nasi Box",
      "harga_rp": 25000,
      "min_order": 100
    }
  ]
}
```

### Rekomendasi (POST)

```bash
curl -X POST "http://localhost:5000/api/recommendations" \
  -H "Content-Type: application/json" \
  -d '{"clicked_items": ["Paket Ekonomis 2", "Batagor"], "top_k": 6, "decay": 0.7}'
```

Response:

```json
{
  "mode": "session_hybrid",
  "clicked_items": ["Paket Ekonomis 2", "Batagor"],
  "session_recommendations": [
    {
      "nama_item": "Cap Cay Goreng",
      "kategori": "Aneka Cah",
      "harga_rp": null,
      "min_order": null,
      "skor": 0.4755
    }
  ],
  "similar_items": [
    {
      "nama_item": "Semanggi",
      "kategori": null,
      "harga_rp": 10000,
      "min_order": 100,
      "skor": 0.3643
    }
  ],
  "frequently_ordered_together": [
    {
      "nama_item": "Cap Cay Goreng",
      "kategori": "Aneka Cah",
      "harga_rp": null,
      "min_order": null,
      "skor": 0.2507
    }
  ]
}
```

### Rekomendasi (GET)

```bash
curl "http://localhost:5000/api/recommendations?item=Ayam%20Goreng%20Laos&top_k=6"
```

Jika `clicked_items` kosong atau tidak ada yang cocok dengan katalog, endpoint mengembalikan `mode: "cold_start"` berisi Top-K berdasarkan `pop_score`.

## Aturan Validasi

- `top_k`: bilangan bulat, dibatasi rentang 1–20.
- `decay`: angka `0 < decay <= 1`.
- Body JSON tidak valid, `clicked_items` bukan list string, atau `top_k`/`decay` tidak valid → HTTP `400` dengan JSON `{"error": "..."}`.
- Semua nilai `NaN`/`NA` dikonversi menjadi `null` agar JSON valid.
