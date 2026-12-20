# Reza Catering — Backend API Documentation & Contract

Backend REST API menggunakan **Express.js**, **Sequelize ORM**, dan **MySQL** untuk sistem pemesanan dan rekomendasi **Reza Catering**.

---

## 1. Setup Lokal & Menjalankan Server

1. Pastikan **MySQL 8.x** berjalan dan buat database `reza_catering` serta `reza_catering_test`.
2. Salin `.env.example` menjadi `.env` dan isi konfigurasi lokal Anda (jangan pernah commit `.env` ke Git):
   ```env
   PORT=5001
   NODE_ENV=development
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=reza_catering
   DB_TEST_NAME=reza_catering_test
   # Opsional — hanya untuk integrasi server-to-server di masa depan
   # API_KEYS=<isi-api-key-server-anda>
   JWT_SECRET=<isi-jwt-secret-anda>
   JWT_EXPIRES_IN=15m
   JWT_REFRESH_SECRET=<isi-jwt-refresh-secret-berbeda>
   JWT_REFRESH_EXPIRES_IN=7d
   CORS_ORIGIN=http://localhost:5173
   FRONTEND_URL=http://localhost:5173
   # Opsional — reset password via email (tanpa SMTP di dev, link reset di-log ke console)
   RESET_PASSWORD_EXPIRES_MINUTES=30
   SMTP_HOST=
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=
   SMTP_PASS=
   SMTP_FROM=Reza Catering <no-reply@rezacatering.local>
   ```
   `CORS_ORIGIN` mendukung satu origin atau beberapa origin dipisahkan koma, misalnya
   `CORS_ORIGIN=http://localhost:5173,https://domain-production.com`.
   `FRONTEND_URL` dipakai untuk membentuk tautan reset password
   (`{FRONTEND_URL}/reset-password?token=...`). Di production `SMTP_HOST` wajib diisi.
3. Install dependencies, jalankan migrasi per tabel, dan isi data awal (seeder):
   ```powershell
   npm install
   npm run db:migrate
   npm run db:seed
   ```
4. Jalankan server:
   ```powershell
   npm run dev
   ```
5. Jalankan pengujian:
   - `npm run test:unit` — Unit test (tanpa database)
   - `npm run test:integration` — Integration test pada database `reza_catering_test`
   - `npm test` — Seluruh unit + integration test
   - `npm run test:ps` — End-to-end endpoint test via PowerShell
6. Cek isi database dengan cepat:
   ```powershell
   npm run db:check            # daftar tabel + jumlah baris (Aiven via .env.production)
   node scripts/db-check.js menus
   node scripts/db-check.js --local
   ```

---

## 2. Panduan Integrasi untuk Frontend (FE)

### Ringkasan Cepat untuk FE

| Item | Nilai |
| :--- | :--- |
| **Base URL Production** | `https://datara-production.up.railway.app/api` |
| **Base URL Lokal** | `http://localhost:5001/api` |
| **Env FE (production)** | `VITE_API_URL=https://datara-production.up.railway.app/api` |
| **Env FE (lokal)** | `VITE_API_URL=http://localhost:5001/api` |
| **Health check** | `GET https://datara-production.up.railway.app/api/health` |
| **Postman** | `postman/RezaCatering.postman_collection.json` + `postman/RezaCatering.postman_environment.json` |

- **Chatbot**: FE cukup memanggil `POST {VITE_API_URL}/ai/chat` (sudah otomatis lewat `VITE_API_URL`). `VITE_AI_API_URL` opsional — hanya kalau ingin menembak service AI langsung.
- **CORS production** saat ini `CORS_ORIGIN=*` (sementara). Setelah domain FE final, set `CORS_ORIGIN` dan `FRONTEND_URL` di Railway Variables ke domain FE, lalu redeploy.
- **Akun demo (dari seeder)**:
  - Customer: `customer@example.com` / `Customer123!` (telepon `081298765432`)
  - Admin: `admin@rezacatering.com` / `AdminReza123!`
- **Contoh panggil API**:
  ```js
  const base = import.meta.env.VITE_API_URL;

  // Publik
  const menus = await fetch(`${base}/catalog/menus?page=1&limit=10`).then((r) => r.json());

  // Terproteksi
  const me = await fetch(`${base}/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  }).then((r) => r.json());

  // Login
  const login = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'customer@example.com', password: 'Customer123!' }),
  }).then((r) => r.json());
  ```
- **Rate limit**: `/api/*` maksimal 300 request / 15 menit per IP; `/api/auth/*` 20 request / 15 menit per IP; `/api/bookings/track` 30 request / 15 menit per IP.

### Base URL, CORS & Global Headers
- **Base URL**: `http://localhost:5001/api` (lokal) atau `https://datara-production.up.railway.app/api` (production)
- **Header Umum**:
  ```http
  Content-Type: application/json
  ```
- **Header untuk Endpoint Terproteksi**:
  ```http
  Authorization: Bearer <access_token>
  ```
- **CORS**: backend hanya menerima request browser dari origin yang terdaftar di `CORS_ORIGIN`.
  Methods yang diizinkan: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`.
  Allowed headers: `Content-Type`, `Authorization`. Credentials diaktifkan (`credentials: true`).
- **Catatan API Key**: frontend browser **tidak perlu** header `x-api-key`. API key hanya
  disiapkan untuk integrasi server-to-server di masa depan dan tidak diwajibkan oleh route mana pun saat ini.

### Format Response Standar
**Success (List dengan Pagination):**
```json
{
  "success": true,
  "message": "...",
  "data": [ ... ],
  "meta": {
    "pagination": {
      "total": 9,
      "page": 1,
      "limit": 10,
      "total_pages": 1,
      "has_next_page": false,
      "has_prev_page": false
    }
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Penjelasan error",
  "details": [{ "path": "field", "message": "detail validasi" }]
}
```

### Aturan Bisnis Penting untuk UI/FE
1. **Minimum Undangan**: `100` undangan (`< 100` ditolak `400 MIN_INVITATIONS_NOT_MET`).
2. **Estimasi Tamu**:
   - `wedding`: `U * 2 * 0.8` (100 undangan = 160 tamu).
   - `non_wedding`: `U * 2` (100 undangan = 200 tamu).
3. **Sumber Kebenaran Harga**: FE tidak boleh menentukan harga final. Jika FE mengirim `client_total_amount` saat `POST /api/bookings` dan nilainya berbeda dengan kalkulasi backend, request ditolak (`400 PRICE_MANIPULATION_DETECTED`).
4. **Bundling (MVP)**: Paket bundling bersifat tetap (`is_customizable: false`). Kapasitas bundling dibandingkan dengan `invitation_quantity`, bukan estimasi tamu.
5. **Kapasitas Kalender**: Maksimal `3` booking berstatus `confirmed` per tanggal (lintas semua jenis acara). Status `pending` dan `cancelled` tidak mengurangi kuota.
6. **Pembayaran DP**: Minimal DP `Rp1.000.000` (`400 MIN_DP_NOT_MET`) dan tidak boleh melebihi sisa tagihan (`400 PAYMENT_EXCEEDS_TOTAL`). Upload bukti bayar tidak otomatis mengubah status booking menjadi `confirmed`.
7. **Token Lifecycle**: `access_token` berumur singkat (`15m`). Jika FE menerima `401` karena token kedaluwarsa, panggil `POST /api/auth/refresh` dengan `refresh_token` untuk mendapatkan pasangan token baru (rotasi token). Jangan gunakan ulang `refresh_token` lama yang sudah di-rotate karena akan memicu *reuse detection* dan me-revoke seluruh sesi user.

---

## 3. API Contract

### A. Health Check
| Method | Endpoint | Auth | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Cek status server |

---

### B. Authentication (`/api/auth`)
Endpoint authentication dapat diakses tanpa API key. Untuk mencegah brute-force,
route `/api/auth/*` dibatasi maksimal **20 request per 15 menit per IP**.
Jika melebihi batas, server mengembalikan `429` dengan kode `TOO_MANY_REQUESTS`.

#### 1. `POST /api/auth/register`
- **Body**:
  ```json
  {
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "password": "Password123!",
    "phone": "081234567890"
  }
  ```
- **Response `201`**:
  ```json
  {
    "success": true,
    "message": "Registration successful",
    "data": {
      "user": { "id": 1, "name": "Budi Santoso", "email": "budi@example.com", "phone": "081234567890", "role": "customer", "is_active": true },
      "access_token": "<jwt_access_token>",
      "refresh_token": "<jwt_refresh_token>",
      "token_type": "Bearer",
      "expires_in": "15m"
    }
  }
  ```

#### 2. `POST /api/auth/login`
- **Body**: `{ "email": "budi@example.com", "password": "Password123!" }`
- **Response `200`**: Sama seperti payload `register`.

#### 3. `POST /api/auth/refresh`
- **Body**: `{ "refresh_token": "<jwt_refresh_token>" }`
- **Response `200`**: Mengembalikan `user`, `access_token` baru, dan `refresh_token` baru (token lama otomatis di-revoke).
- **Error `401`**: `INVALID_REFRESH_TOKEN`, `REFRESH_TOKEN_REVOKED`, `REFRESH_TOKEN_EXPIRED`.

#### 4. `POST /api/auth/logout`
- **Body**: `{ "refresh_token": "<jwt_refresh_token>" }`
- **Response `200`**: `{ "success": true, "message": "Logged out successfully", "data": { "logged_out": true } }`

#### 5. `POST /api/auth/forgot-password`
- **Body**: `{ "email": "budi@example.com" }`
- **Response `200`**: Selalu balas generik `{ "requested": true }` agar tidak membocorkan apakah email terdaftar. Jika user aktif, backend membuat token reset (hashed di `password_reset_tokens`, berlaku `RESET_PASSWORD_EXPIRES_MINUTES`, default 30 menit, token lama otomatis hangus) dan mengirim tautan `{FRONTEND_URL}/reset-password?token=...` lewat SMTP.

#### 6. `POST /api/auth/reset-password`
- **Body**: `{ "token": "<token_dari_email>", "new_password": "PasswordBaru123!" }`
- **Response `200`**: `{ "password_reset": true }`. Token sekali pakai; semua refresh token user di-revoke sehingga harus login ulang.
- **Error `400`**: `INVALID_RESET_TOKEN` (token salah, kadaluarsa, atau sudah dipakai).

#### 7. `GET /api/auth/me`
- **Header**: `Authorization: Bearer <access_token>`
- **Response `200`**: Data profil user yang sedang login.

---

### C. Public Catalog (`/api/catalog`)
Semua endpoint catalog bersifat publik (tanpa autentikasi) dan mendukung pagination
`?page=1&limit=10` (maksimal `limit=100`).

| Method | Endpoint | Query Params Opsional | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/catalog/event-types` | `page`, `limit` | Daftar jenis acara aktif (`wedding`, `non_wedding`) |
| `GET` | `/api/catalog/services` | `page`, `limit` | Daftar layanan (`prasmanan`, `joglo`) beserta `prices` |
| `GET` | `/api/catalog/menus` | `page`, `limit`, `service_code`, `category_slug` | Daftar menu aktif beserta kategori & harga per porsi |
| `GET` | `/api/catalog/bundles` | `page`, `limit` | Daftar paket bundling tetap beserta `image_url` |
| `GET` | `/api/catalog/packages` | `page`, `limit` | Daftar paket Katalog 2027 aktif beserta `components` dan kategorinya |

---

### D. Dynamic Pricing & Recommendation Engine

#### 1. `POST /api/pricing/calculate`
- **Body (Mode Custom / Recommendation)**:
  ```json
  {
    "event_type": "wedding",
    "invitation_quantity": 100,
    "mode": "custom",
    "items": [
      { "menu_id": 1, "slot_index": 1 },
      { "menu_id": 5, "slot_index": 2 }
    ]
  }
  ```
- **Body (Mode Bundle)**:
  ```json
  {
    "event_type": "wedding",
    "invitation_quantity": 200,
    "mode": "bundle",
    "bundle_id": 1
  }
  ```
- **Body (Mode Katalog 2027 — Paket + Add-on Joglo)**:
  ```json
  {
    "event_type": "wedding",
    "invitation_quantity": 100,
    "package_code": "P03",
    "package_quantity": 160,
    "addons": [{ "menu_id": 5, "qty": 100 }]
  }
  ```
- **Response `200`**: Mengembalikan `event_summary`, `configuration_type`, `bundle`, `items` (dengan `portions` & `subtotal`), dan `total_amount`.
- **Error `400`**: `MIN_INVITATIONS_NOT_MET`, `MIN_ORDER_NOT_MET`, `BUNDLE_CAPACITY_EXCEEDED`, `BUNDLE_CUSTOMIZATION_NOT_ALLOWED`, `INVALID_OR_INACTIVE_MENU`, `INSUFFICIENT_PORTIONS`.

#### 2. `POST /api/recommendations`
- **Body**:
  ```json
  {
    "event_type": "wedding",
    "invitation_quantity": 100,
    "budget": 7000000,
    "service_preferences": ["buffet", "joglo", "bundle"],
    "menu_preferences": [1, 5]
  }
  ```
- **Mesin**: memakai Katalog 2027 (paket `Paket Prasmanan`/`Paket Menu Tradisional`, kombinasi tambahan Pondok Joglo, dan `Paket Bundling` Wedding Package), bukan katalog menu/bundle lama.
- **Response `200`**:
  *(Catatan: struktur response endpoint ini mengembalikan field langsung di root)*
  ```json
  {
    "success": true,
    "event_summary": {
      "event_type": "wedding",
      "event_type_name": "Pernikahan",
      "invitation_quantity": 100,
      "estimated_attendees": 160,
      "budget": 7000000
    },
    "recommendations": {
      "within_budget": [
        {
          "package_code": "P01",
          "package_quantity": 160,
          "configuration_type": "custom",
          "title": "Paket Ekonomis 1",
          "total_cost": 4960000,
          "total_price": 4960000,
          "components": [ ... ],
          "addons": [],
          "budget_status": "within_budget",
          "difference_from_budget": 2040000
        }
      ],
      "above_budget": [ ... ]
    },
    "counts": { "within_budget": 2, "above_budget": 5 },
    "message": "Ditemukan 2 konfigurasi Katalog 2027 sesuai anggaran Anda dan 5 alternatif di atas budget."
  }
  ```
  `within_budget` diurutkan dari total terbesar (paling mendekati budget), `above_budget` dari selisih terkecil. Field `total_price`, `budget_difference`, `budget_status`, `price_breakdown`, `selected_menus` dipertahankan sebagai alias kompatibilitas.

---

### E. Booking & Payment (Customer)

#### 1. `GET /api/bookings/availability`
- **Akses**: Publik
- **Query**:
  - Cek satu tanggal: `?date=2027-01-15` -> `{ date, max_capacity: 3, confirmed_count, remaining_slots, status: "Available" | "Fully booked", is_available }`
  - Cek rentang tanggal (default rolling 1 tahun): `?start_date=2026-12-01&end_date=2027-11-30` -> `{ range, max_capacity_per_date: 3, booked_dates: [...] }`

#### 2. `POST /api/bookings`
- **Header**: `Authorization: Bearer <access_token>`
- **Body**:
  ```json
  {
    "event_type": "wedding",
    "event_date": "2027-01-15",
    "event_time": "11:00 WIB",
    "location": "Gedung Graha Saba",
    "invitation_quantity": 100,
    "budget": 10000000,
    "configuration_type": "custom",
    "items": [{ "menu_id": 1, "slot_index": 1 }],
    "client_total_amount": 4640000,
    "notes": "Catatan opsional"
  }
  ```
- **Response `201`**: Detail booking beserta `items` snapshot.
- **Error**: `400 PRICE_MANIPULATION_DETECTED`, `400 INVALID_EVENT_DATE`, `409 DATE_FULLY_BOOKED`.

#### 3. `GET /api/my-bookings`
- **Header**: `Authorization: Bearer <access_token>`
- **Query**: `?status=pending|confirmed|cancelled|completed&page=1&limit=10`
- **Response `200`**: Daftar booking milik user yang login beserta `meta.pagination`.

#### 4. `GET /api/bookings/:id`
- **Header**: `Authorization: Bearer <access_token>`
- **Response `200`**: Detail booking (`403` jika bukan pemilik dan bukan admin).

#### 5. `POST /api/bookings/:id/payments`
- **Header**: `Authorization: Bearer <access_token>`
- **Body**:
  ```json
  {
    "amount": 1500000,
    "payment_type": "dp",
    "proof_url": "https://storage.example.com/bukti-transfer.jpg"
  }
  ```
- **Response `201`**: Record pembayaran berstatus `verification_status: "pending"`.
- **Error `400`**: `MIN_DP_NOT_MET`, `PAYMENT_EXCEEDS_TOTAL`.

#### 6. `GET /api/bookings/track` (Public — lacak pesanan tanpa login)
- **Akses**: Publik
- **Query** (wajib isi salah satu identifier + nomor telepon):
  - `?booking_code=RC-20261128-A1B2C3&phone=081234567890`
  - atau `?booking_id=12&phone=081234567890`
- **Aturan nomor telepon**: harus sama dengan `phone` pada akun pemilik booking. Format
  `08xx`, `628xx`, `+62 8xx`, spasi, dan tanda hubung dinormalisasi otomatis sebelum dicocokkan.
- **Response `200`**: Detail booking yang sudah disanitasi (tanpa email, nomor telepon disamarkan,
  tanpa URL bukti pembayaran):
  ```json
  {
    "success": true,
    "message": "Booking tracking retrieved",
    "data": {
      "id": 12,
      "booking_code": "RC-20261128-A1B2C3",
      "status": "confirmed",
      "event_date": "2027-01-15",
      "event_time": "11:00 WIB",
      "location": "Gedung Graha Saba",
      "invitation_quantity": 100,
      "estimated_attendees": 160,
      "total_amount": "4640000.00",
      "paid_amount": "1500000.00",
      "remaining_amount": "3140000.00",
      "user": { "id": 2, "name": "Budi Santoso", "phone": "0812****890" },
      "items": [ ... ],
      "payments": [ ... ]
    }
  }
  ```
- **Error `404 BOOKING_NOT_FOUND`**: booking tidak ada **atau** nomor telepon tidak cocok
  (pesan dibuat generik agar kode booking tidak bisa ditebak).
- **Rate limit**: maksimal 30 request per 15 menit per IP (`429 TOO_MANY_REQUESTS`).
- **Data demo** dari seeder `20261209000001-seed-sample-bookings.js` (telepon `081298765432`):
  - `RC-20261209-DEMO01` — status `confirmed`, DP terverifikasi
  - `RC-20261209-DEMO02` — status `pending`, pembayaran menunggu verifikasi
  - `RC-20261209-DEMO03` — status `completed`, paket bundling lunas

  Jika katalog sudah pernah di-seed, jalankan seeder ini saja:
  ```powershell
  npx sequelize-cli db:seed --seed 20261209000001-seed-sample-bookings.js
  ```

---

### F. Admin Endpoints (`/api/admin`)
Semua endpoint di bawah wajib `Authorization: Bearer <admin_access_token>` (role `admin`;
selain admin mendapat `403 FORBIDDEN`).

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Ringkasan jumlah booking per status, pembayaran, dan total revenue terverifikasi |
| `GET` | `/api/admin/bookings` | Daftar semua booking (`?status=...&event_date=YYYY-MM-DD&page=1&limit=20`) |
| `PATCH` | `/api/admin/bookings/:id/status` | Ubah status booking (`{ "status": "confirmed" \| "cancelled" \| "completed" \| "pending" }`). Menggunakan lock kapasitas tanggal (`409 DATE_FULLY_BOOKED` jika penuh) |
| `GET` | `/api/admin/services` | Daftar layanan (`?page=1&limit=10`) |
| `POST` | `/api/admin/services` | Tambah layanan (`code`, `name`, `service_type`, `description?`) |
| `PUT` / `PATCH` | `/api/admin/services/:id` | Update layanan |
| `DELETE` | `/api/admin/services/:id` | Hapus layanan |
| `GET` | `/api/admin/menus` | Daftar menu (`?page=1&limit=10`) |
| `POST` | `/api/admin/menus` | Tambah menu (`service_id`, `category_id`, `name`, `price_per_portion`, `description?`) |
| `PUT` / `PATCH` | `/api/admin/menus/:id` | Update menu |
| `DELETE` | `/api/admin/menus/:id` | Hapus menu |
| `GET` | `/api/admin/packages` | Daftar paket Katalog 2027 beserta `components` dan `categories` (`?page=1&limit=10`) |
| `POST` | `/api/admin/packages` | Tambah paket (`code`, `group_name`, `name`, `price`, `unit`, `min_order`, `capacity?`, `capacity_unit?`, `description?`, `is_active?`, `components?: [{ sort_order, component_type, label, selection_count?, options_json?, joglo_price_rp?, qty_pax?, ref_package_id?, ref_menu_id?, category_ids?: [id] }]`) |
| `PUT` / `PATCH` | `/api/admin/packages/:id` | Update paket. Jika `components` dikirim, seluruh komponen paket diganti dengan array baru |
| `DELETE` | `/api/admin/packages/:id` | Hapus paket (komponen ikut terhapus) |
| `GET` | `/api/admin/package-menu-options` | Daftar opsi menu pilihan paket (`?page=1&limit=10`) |
| `POST` | `/api/admin/package-menu-options` | Tambah opsi (`code`, `category_id`, `name`, `is_recommended?`, `is_active?`) |
| `PUT` / `PATCH` | `/api/admin/package-menu-options/:id` | Update opsi menu paket |
| `DELETE` | `/api/admin/package-menu-options/:id` | Hapus opsi menu paket |
| `GET` | `/api/admin/bundles` | Daftar bundling (`?page=1&limit=10`) |
| `POST` | `/api/admin/bundles` | Tambah bundling (`code`, `name`, `price`, `capacity_invitations`, `description?`, `image_url?`) |
| `PUT` / `PATCH` | `/api/admin/bundles/:id` | Update bundling (`is_customizable` tetap dikunci `false` pada MVP) |
| `DELETE` | `/api/admin/bundles/:id` | Hapus bundling |
| `GET` | `/api/admin/recommendation-rules` | Daftar aturan rekomendasi (`?page=1&limit=10`) |
| `POST` | `/api/admin/recommendation-rules` | Tambah aturan (`code`, `name`, `components_json`, `priority?`) |
| `PUT` / `PATCH` | `/api/admin/recommendation-rules/:id` | Update aturan rekomendasi |
| `DELETE` | `/api/admin/recommendation-rules/:id` | Hapus aturan rekomendasi |
| `GET` | `/api/admin/users` | Daftar user (`?role=customer\|admin&is_active=true\|false&page=1&limit=10`), tanpa `password_hash` |
| `POST` | `/api/admin/users` | Tambah user (`name`, `email`, `password`, `phone?`, `role?`, `is_active?`) |
| `PUT` / `PATCH` | `/api/admin/users/:id` | Update user (`name?`, `email?`, `password?`, `phone?`, `role?`, `is_active?`). Admin tidak bisa ubah role/nonaktifkan akun sendiri |
| `DELETE` | `/api/admin/users/:id` | Nonaktifkan user (soft delete; riwayat booking/payment tetap). Admin tidak bisa menghapus akun sendiri |
| `GET` | `/api/admin/payments` | Daftar pembayaran (`?verification_status=pending\|verified\|rejected&booking_id=...&page=1&limit=10`) |
| `PATCH` | `/api/admin/payments/:id/verify` | Verifikasi/tolak pembayaran (`{ "verification_status": "verified" \| "rejected", "rejection_reason"?: "..." }`) |

---

### G. AI Service Bridge (`/api/ai`)
Jembatan server-to-server ke service AI Flask (`ai/`). Konfigurasi lewat env `AI_SERVICE_URL`
(default `http://localhost:5000`; Cloud Run produksi: `https://reza-catering-ai-50141537493.asia-southeast2.run.app`), `AI_SERVICE_TIMEOUT_MS` (default `60000`, agar tahan cold start Cloud Run), dan
`AI_CHAT_TIMEOUT_MS` (default `60000`, karena chat RAG memanggil Gemini).
Route lama (`POST /api/recommendations`, `GET /api/health`) tetap knowledge-based dan tidak berubah.

| Method | Endpoint | Query/Body | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ai/health` | - | Status, bobot model, dan metadata katalog AI |
| `GET` | `/api/ai/katalog` | `q`, `kategori`, `kelompok`, `limit` | Katalog item model AI (`data` = items, `meta.total`). `kelompok` contoh: `Menu Joglo`, `Snack Box`, `Paket Nasi Box`; nilai `semua` diabaikan |
| `POST` | `/api/ai/recommendations` | `{ clicked_items, top_k?, decay? }` | Rekomendasi click-item AI (`session_hybrid` / `cold_start`) |
| `GET` | `/api/ai/recommendations` | `item`, `clicked_items`, `top_k`, `decay` | Rekomendasi click-item AI via query |
| `POST` | `/api/ai/chat` | `{ message, history?, clicked_items? }` | Chatbot RAG katalog & FAQ. Response: `{ success: true, data: { reply, sources } }`. `message` maks. 500 karakter |

Response rekomendasi AI: `{ success: true, mode, clicked_items, session_recommendations, similar_items, frequently_ordered_together }`.

Mapping error dari service AI:
- `400` validasi AI (mis. `invalid_message`, `message_too_long`, `invalid_history`,
  `invalid_clicked_items`, `limit`/`top_k`/`decay` tidak valid) → `400 AI_VALIDATION_ERROR`
  dengan `message` ramah dari AI.
- `503` AI tidak siap (`chat_unavailable` / artefak model belum siap) → `503 AI_SERVICE_UNAVAILABLE`.
- `503` upstream Gemini gagal/kuota habis (`chat_upstream_error`) → `503 AI_UPSTREAM_ERROR`.
- `500` error internal AI → `500 AI_SERVICE_ERROR`; error lain dari AI → `502 AI_SERVICE_ERROR`.
- AI tidak bisa dihubungi/timeout → `502 AI_SERVICE_UNAVAILABLE`.

---

## 4. Daftar Kode Error HTTP

| HTTP Status | Kapan Terjadi |
| :--- | :--- |
| `400 Bad Request` | Validasi Zod gagal (`VALIDATION_ERROR`), undangan `< 100`, manipulasi harga, DP `< Rp1.000.000`, pembayaran melebihi sisa tagihan, kustomisasi bundle MVP, atau token reset password tidak valid/kadaluarsa (`INVALID_RESET_TOKEN`) |
| `401 Unauthorized` | JWT access token tidak ada/invalid/expired, atau refresh token invalid/revoked |
| `403 Forbidden` | Role bukan `admin` mengakses `/api/admin/*`, atau customer mengakses booking milik user lain |
| `404 Not Found` | Resource atau route tidak ditemukan |
| `409 Conflict` | Email sudah terdaftar (`EMAIL_EXISTS`) atau kuota 3 booking confirmed pada tanggal tersebut sudah penuh (`DATE_FULLY_BOOKED`) |
| `429 Too Many Requests` | Terlalu banyak request ke `/api/auth/*` dari IP yang sama (maksimal 20 request per 15 menit, kode `TOO_MANY_REQUESTS`) |

---

## 5. Deploy Production (Railway + Aiven MySQL)

- **URL API**: `https://datara-production.up.railway.app/api`
- **Database**: Aiven MySQL (SSL wajib → `DB_SSL=true`)
- **Service**: Railway, branch `backend`, Root Directory `backend`, builder Dockerfile (`railway.json`), target port domain `8080` (mengikuti `PORT` dari Railway).
- **Env production**: disimpan di Railway Variables (contoh lengkap di `.env.production`, file ini di-gitignore).

Menjalankan migrasi/seed ke database production dari laptop:

```powershell
cd backend
Get-Content .env.production | Where-Object { $_ -match '^[^#].*=' } | ForEach-Object {
  $k,$v = $_ -split '=',2
  Set-Item -Path "Env:$($k.Trim())" -Value $v.Trim()
}
npm run db:migrate:prod
npm run db:seed:prod
npm run db:check
```

Catatan: fitur reset password via email butuh `SMTP_*` diisi di Railway Variables; tanpa itu endpoint forgot-password akan error di production.
