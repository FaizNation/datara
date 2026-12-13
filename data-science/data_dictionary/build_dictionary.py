from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent

# (path, nama tabel, keterangan tabel, {kolom: (jenis, deskripsi)})  jenis: asli / turunan
BK = {
 "booking_id": ("asli", "ID unik pengajuan pemesanan, format BK-tahun-nomor. 5 ID yang kosong pada data mentah direkonstruksi dari celah nomor urut."),
 "tanggal_pengajuan": ("asli", "Tanggal customer mengajukan pesanan (YYYY-MM-DD)."),
 "tanggal_acara": ("asli", "Tanggal acara berlangsung (YYYY-MM-DD)."),
 "nama_customer": ("asli", "Nama customer (data simulasi)."),
 "no_hp": ("asli", "Nomor HP customer (simulasi), diawali 08. Nomor dengan jumlah digit tidak valid diubah menjadi kosong. Baca sebagai teks (dtype=str) agar angka 0 di depan tidak hilang."),
 "jenis_acara": ("asli", "Jenis acara: Pernikahan, Khitanan, Syukuran/Selamatan, Aqiqah, Reuni/Arisan, Seminar/Wisuda, Acara Kantor, Ulang Tahun, Buka Bersama, Tidak Diketahui."),
 "lokasi_kota": ("asli", "Kota lokasi acara (9 kota: Surabaya, Gresik, Sidoarjo, Mojokerto, Pasuruan, Malang, Jombang, Lamongan, Tidak Diketahui)."),
 "jumlah_undangan": ("asli", "Jumlah undangan yang disebutkan customer (orang). Nilai salah ketik (>1500), kosong, atau tidak sesuai item diganti estimasi dari jumlah tamu (lihat flag_undangan_diperbaiki)."),
 "skema_pesanan": ("asli", "Skema layanan: Buffet+Joglo Standar, Buffet+Joglo Hemat, Prasmanan Saja, Joglo Standar, Nasi Box, Snack Box, Bundling, Tumpeng."),
 "paket_utama": ("asli", "Paket utama yang dipilih (21 paket, mis. Paket Ekonomis 1, Paket Spesial 2, Paket Bundling 40 Juta A, Nasi Tumpeng 20 Orang)."),
 "jumlah_tamu_hadir": ("asli", "Perkiraan tamu yang hadir; dasar penghitungan porsi dan harga. Nilai tidak valid diganti estimasi (lihat flag_tamu_diperbaiki)."),
 "total_pax_menu": ("asli", "Total porsi menu yang disiapkan, dijumlahkan dari item menu; bisa lebih besar dari jumlah tamu bila ada beberapa menu."),
 "budget_customer": ("asli", "Anggaran maksimal customer (Rp). Kosong bila customer belum tahu atau tidak menyebutkan; lihat budget_status."),
 "biaya_transport": ("asli", "Biaya transport (Rp). Bernilai 0 bila tidak ada biaya transport."),
 "total_harga": ("asli", "Total tagihan (Rp) termasuk transport. Nilai negatif dijadikan positif; nilai kosong atau tidak cocok dihitung ulang dari booking_items (lihat flag_total_negatif dan flag_total_diperbaiki)."),
 "dp_nominal": ("asli", "Nominal uang muka / DP (Rp). Kosong bila belum ada DP atau DP tidak wajar (DP lebih besar dari total)."),
 "status_booking": ("asli", "Status pemesanan: Dikonfirmasi, Ditolak/Dibatalkan, Menunggu Konfirmasi."),
 "status_pembayaran": ("asli", "Status pembayaran: Lunas, DP, Belum DP, Tidak Berlaku (untuk pesanan ditolak), Tidak Diketahui."),
 "channel": ("asli", "Sumber pengajuan: WhatsApp, Instagram, Google Maps/Review, Referral (teman/keluarga), Linktree, Walk-in kantor, Tidak Diketahui."),
 "waktu_respon_jam": ("asli", "Lama admin merespons pengajuan, dalam jam."),
 "alasan_penolakan": ("asli", "Alasan penolakan/pembatalan. Hanya terisi untuk status Ditolak/Dibatalkan (8 alasan, mis. Kuota harian penuh (3/3), Budget tidak sesuai, Pengajuan kurang dari H-7)."),
 "bonus_promo": ("asli", "Bonus promo yang diberikan (jarang terisi)."),
 "catatan": ("asli", "Catatan bebas dari customer atau admin (13 variasi, mis. Request menu tanpa pedas)."),
 "label_data": ("asli", "Penanda sumber data; selalu bernilai SIMULASI."),
 "jam_mulai": ("turunan", "Jam mulai acara (0-23, desimal), hasil pemecahan kolom jam_acara data mentah."),
 "jam_selesai": ("turunan", "Jam selesai acara (0-23), hasil pemecahan jam_acara. Kosong bila jam selesai tidak dicatat."),
 "durasi_jam": ("turunan", "Durasi layanan dalam jam = jam_selesai - jam_mulai."),
 "periode_acara": ("turunan", "Periode hari berdasarkan jam_mulai: Pagi (<11), Siang (11 sampai <15), Sore (15 sampai <18), Malam (>=18)."),
 "budget_status": ("turunan", "Disebutkan bila customer menyebut anggaran; Belum Tahu/Fleksibel bila tidak."),
 "wilayah": ("turunan", "Pengelompokan lokasi_kota: Surabaya, Sidoarjo, Gresik, Tidak Diketahui, dan Luar Kota (kota lain)."),
 "flag_tanggal_tertukar": ("turunan", "True bila tanggal pengajuan lebih besar dari tanggal acara pada data mentah dan sudah ditukar kembali."),
 "flag_total_negatif": ("turunan", "True bila total_harga mentah bernilai negatif (sudah dijadikan positif)."),
 "no_hp_valid": ("turunan", "True bila format nomor HP valid (08 diikuti 8-11 digit)."),
 "flag_total_diperbaiki": ("turunan", "True bila total_harga diganti hasil hitung ulang dari rincian item + transport."),
 "flag_tamu_diperbaiki": ("turunan", "True bila jumlah_tamu_hadir diganti estimasi dari item pesanan atau jumlah undangan."),
 "flag_dp_melebihi_total": ("turunan", "True bila DP mentah lebih besar dari total harga (dp_nominal dikosongkan)."),
 "flag_dp_di_bawah_1jt": ("turunan", "True bila DP di bawah Rp1 juta padahal total harga minimal Rp1 juta."),
 "lead_time_hari": ("turunan", "Selisih hari antara tanggal_acara dan tanggal_pengajuan."),
 "flag_kurang_h7": ("turunan", "True bila lead_time_hari < 7 (pengajuan kurang dari H-7)."),
 "flag_durasi_gt4jam": ("turunan", "True bila durasi_jam lebih dari 4 jam."),
 "flag_di_bawah_min_order": ("turunan", "True bila jumlah_tamu_hadir di bawah minimum order skema pesanan (mis. 150 untuk skema Buffet/Prasmanan)."),
 "booking_aktif_pada_tanggal": ("turunan", "Jumlah booking aktif (tidak ditolak/dibatalkan) pada tanggal_acara yang sama."),
 "flag_kuota_melebihi": ("turunan", "True bila booking_aktif_pada_tanggal melebihi kuota harian (3)."),
 "flag_undangan_diperbaiki": ("turunan", "True bila jumlah_undangan diganti estimasi (salah ketik, kosong, atau tidak sesuai item)."),
 "harga_per_tamu": ("turunan", "total_harga dibagi jumlah_tamu_hadir (Rp per tamu)."),
 "flag_outlier_jumlah_undangan": ("turunan", "True bila jumlah_undangan outlier menurut IQR (dipertahankan karena transaksi wajar)."),
 "flag_outlier_total_harga": ("turunan", "True bila total_harga outlier menurut IQR (dipertahankan)."),
 "flag_outlier_harga_per_tamu": ("turunan", "True bila harga_per_tamu outlier menurut IQR (dipertahankan)."),
 "flag_outlier_waktu_respon_jam": ("turunan", "True bila waktu_respon_jam outlier menurut IQR (dipertahankan)."),
 "tahun_acara": ("turunan", "Tahun dari tanggal_acara."),
 "bulan_acara": ("turunan", "Bulan (1-12) dari tanggal_acara."),
 "hari_acara": ("turunan", "Nama hari dari tanggal_acara (bahasa Inggris, mis. Saturday)."),
 "is_weekend": ("turunan", "True bila tanggal_acara jatuh pada Sabtu atau Minggu."),
 "kelompok_total": ("turunan", "Kelompok nilai total_harga: <=5jt, 5-10jt, 10-20jt, >20jt."),
}
IT = {
 "booking_id": ("asli", "ID pemesanan; kunci penghubung ke bookings_clean (relasi banyak item ke satu booking)."),
 "item_tipe": ("asli", "Jenis item: PAKET_PRASMANAN, PAKET_NASI_BOX, PAKET_TUMPENG, MENU_JOGLO, MENU_PILIHAN, KUE, TAMBAHAN, BUNDLING, KOMPONEN_BUNDLING."),
 "nama_item": ("asli", "Nama paket atau menu (167 nilai unik), distandarkan terhadap ref_menu_harga."),
 "qty": ("asli", "Jumlah porsi/unit. Nilai kosong diisi median qty item lain pada booking yang sama; BUNDLING bernilai 1."),
 "harga_satuan": ("asli", "Harga per unit (Rp). Hanya terisi untuk item berharga (paket, joglo, kue, tambahan, bundling, tumpeng); item menu pilihan dan komponen bundling kosong karena sudah termasuk harga paket."),
 "subtotal": ("turunan", "qty x harga_satuan (Rp). Kosong untuk item tanpa harga_satuan."),
 "label_data": ("asli", "Penanda sumber data; selalu SIMULASI."),
 "nama_tak_dikenali": ("turunan", "True bila nama_item tidak ada di daftar menu referensi."),
 "flag_harga_beda_ref": ("turunan", "True bila harga_satuan berbeda dari harga di ref_menu_harga."),
 "flag_item_tidak_lengkap": ("turunan", "True bila item berharga tidak dapat dihitung subtotalnya (qty atau harga_satuan kosong)."),
}
KL = {
 "tanggal": ("asli", "Tanggal kalender harian (YYYY-MM-DD)."),
 "status_tanggal": ("asli", "Ketersediaan tanggal: Tersedia, Penuh, Ditutup."),
 "jumlah_booking_aktif": ("asli", "Jumlah booking aktif pada tanggal tersebut (sudah dikoreksi dari data mentah)."),
 "kuota_maks": ("asli", "Kuota maksimal booking per hari; selalu 3."),
 "catatan_admin": ("asli", "Alasan penutupan tanggal (mis. Libur Idul Fitri, Bulan Suro, Perawatan dapur produksi). Terisi hanya pada sebagian kecil tanggal."),
 "diperbarui_oleh": ("asli", "Pihak yang memperbarui kalender: Admin Reza, Admin 2, Sistem, Tidak Diketahui."),
 "label_data": ("asli", "Penanda sumber data; SIMULASI."),
 "jumlah_booking_aktif_raw": ("asli", "Nilai jumlah_booking_aktif asli sebelum dikoreksi."),
 "kuota_maks_raw": ("asli", "Nilai kuota_maks asli sebelum dikoreksi."),
 "baris_direkonstruksi": ("turunan", "True bila baris tanggal dibuat ulang karena hilang dari kalender mentah."),
 "flag_kuota_tidak_standar": ("turunan", "True bila kuota_maks_raw bukan 3."),
 "flag_jumlah_tidak_cocok": ("turunan", "True bila jumlah_booking_aktif_raw berbeda dari jumlah_booking_aktif hasil koreksi."),
 "flag_status_tidak_sinkron": ("turunan", "True bila status mentah tidak sesuai status_tanggal hasil koreksi."),
}
MN = {
 "kategori": ("asli", "Kategori produk (mis. Prasmanan, Menu Joglo, Nasi Tumpeng, Kue / Snack Box, Paket Bundling, Menu Pilihan Prasmanan per jenis)."),
 "nama_item": ("asli", "Nama paket atau menu."),
 "harga_rp": ("asli", "Harga dalam Rupiah menurut satuan. Kosong untuk menu yang sudah termasuk harga paket."),
 "satuan": ("asli", "Satuan harga: per pax, per box, per ekor, per tumpeng, per pcs, per paket (200/300/600 undangan), termasuk harga paket."),
 "min_order": ("asli", "Minimum pemesanan (pax/unit) untuk item tersebut; kosong bila tidak ada."),
 "sumber": ("asli", "Sumber harga (brosur 2025 atau price list kue 2026)."),
}
KP = {
 "kelas_paket": ("model", "Gabungan skema dan paket, format 'skema | paket'. Dasar kelas yang diprediksi model."),
 "skema": ("model", "Skema pesanan kelas tersebut."),
 "paket": ("model", "Nama paket kelas tersebut."),
 "hpt": ("model", "Harga per tamu (Rp) referensi untuk kelas paket."),
 "total_med": ("model", "Median total harga (Rp) pada data historis kelas paket."),
 "n": ("model", "Jumlah booking historis pada kelas paket."),
}
CR = {
 "peringkat": ("model", "Peringkat rekomendasi (1 = teratas)."),
 "skema": ("model", "Skema yang direkomendasikan."),
 "paket": ("model", "Paket yang direkomendasikan."),
 "skor_relatif_%": ("model", "Skor relatif rekomendasi terhadap seluruh kandidat (persen)."),
 "estimasi_total": ("model", "Perkiraan total harga paket (Rp) untuk jumlah undangan tersebut."),
 "status_anggaran": ("model", "Posisi estimasi terhadap anggaran: dalam anggaran, atau di atas anggaran (+x%)."),
 "jenis_acara": ("model", "Masukan contoh: jenis acara."),
 "jumlah_undangan": ("model", "Masukan contoh: jumlah undangan."),
 "anggaran": ("model", "Masukan contoh: anggaran total (Rp)."),
 "wilayah": ("model", "Masukan contoh: wilayah acara."),
}
METRIK = {
 "top1_uji": ("model", "Top-1 pada data uji: proporsi rekomendasi peringkat 1 sama dengan pilihan customer."),
 "hit3_uji": ("model", "Hit@3 pada data uji: pilihan customer ada di 3 rekomendasi teratas."),
 "hit5_uji": ("model", "Hit@5 pada data uji: pilihan customer ada di 5 rekomendasi teratas."),
 "mrr_uji": ("model", "Mean Reciprocal Rank pada data uji; mendekati 1 berarti jawaban benar berada di posisi atas."),
 "F1_uji": ("model", "F1 (makro) pada data uji."),
 "top1_cv": ("model", "Top-1 rata-rata validasi silang."),
 "hit3_cv": ("model", "Hit@3 rata-rata validasi silang."),
 "hit3_cv_sd": ("model", "Simpangan baku Hit@3 antar fold validasi silang."),
 "hit5_cv": ("model", "Hit@5 rata-rata validasi silang."),
 "mrr_cv": ("model", "MRR rata-rata validasi silang."),
}
EV = {"level": ("model", "Level prediksi: Level skema atau Level paket."),
      "model": ("model", "Nama model atau baseline yang dievaluasi."), **METRIK}
AB = {"level": ("model", "Level prediksi: Level skema atau Level paket."),
      "model": ("model", "Nama model."),
      "set_fitur": ("model", "Kelompok fitur kumulatif: A0 dasar, A1 + tamu & anggaran per tamu, A2 + transformasi log & skala, A3 + perbandingan harga brosur, A4 + konteks waktu."),
      "n_fitur": ("model", "Jumlah fitur pada set tersebut."), **{k: v for k, v in METRIK.items()}}
TL = {
 "toleransi_anggaran": ("model", "Batas toleransi anggaran (kelipatan anggaran) saat menyaring kandidat; kosong = tanpa batas."),
 "top1": ("model", "Top-1 pada toleransi tersebut."),
 "hit3": ("model", "Hit@3 pada toleransi tersebut."),
 "mrr": ("model", "MRR pada toleransi tersebut."),
 "kandidat_rata2": ("model", "Rata-rata jumlah paket kandidat yang lolos penyaringan."),
 "persen_tanpa_kandidat": ("model", "Persen kasus tanpa kandidat yang lolos."),
 "persen_top3_ML_melampaui_anggaran": ("model", "Persen kasus top-3 yang estimasinya melebihi anggaran."),
}

TABEL = [
 ("output_clean/bookings_clean.csv", "bookings_clean", "Satu baris = satu pengajuan pemesanan (917 baris). Tabel utama untuk analisis, dashboard, dan model.", BK),
 ("output_clean/booking_items_clean.csv", "booking_items_clean", "Satu baris = satu item (paket/menu) dalam sebuah pemesanan (5.567 baris). Berelasi ke bookings_clean lewat booking_id.", IT),
 ("output_clean/kalender_clean.csv", "kalender_clean", "Satu baris = satu tanggal pada kalender ketersediaan harian (1.063 baris).", KL),
 ("dataset_reza_catering/ref_menu_harga.csv", "ref_menu_harga", "Daftar menu, harga, dan minimum order dari brosur dan price list (164 baris). Referensi katalog menu.", MN),
 ("output_model/katalog_paket.csv", "katalog_paket", "Katalog kelas paket yang menjadi target model rekomendasi (29 baris).", KP),
 ("output_model/contoh_rekomendasi.csv", "contoh_rekomendasi", "Contoh keluaran rekomendasi paket untuk beberapa skenario masukan.", CR),
 ("output_model/evaluasi_perbandingan_model.csv", "evaluasi_perbandingan_model", "Perbandingan model dan baseline pada level skema dan level paket (14 baris).", EV),
 ("output_model/ablasi_fitur.csv", "ablasi_fitur", "Hasil uji ablasi: pengaruh penambahan kelompok fitur terhadap kinerja model.", AB),
 ("output_model/evaluasi_toleransi_anggaran.csv", "evaluasi_toleransi_anggaran", "Pengaruh toleransi anggaran terhadap kinerja rekomendasi.", TL),
]

rows, md = [], []
for path, nama, ket, desk in TABEL:
    d = pd.read_csv(ROOT / path, dtype={"no_hp": str})
    kurang = [c for c in d.columns if c not in desk]
    lebih = [c for c in desk if c not in d.columns]
    assert not kurang and not lebih, f"{nama}: tanpa deskripsi={kurang}, tidak ada di data={lebih}"
    md += [f"## {nama}", "", f"`{path}` | {d.shape[0]:,} baris, {d.shape[1]} kolom", "", ket, "",
           "| Kolom | Tipe | Jenis | Kosong | Deskripsi |", "|---|---|---|---|---|"]
    for c in d.columns:
        s = d[c]
        tipe = {"bool": "boolean", "int64": "integer", "float64": "numerik"}.get(str(s.dtype), "teks")
        if c in ("tanggal_pengajuan", "tanggal_acara", "tanggal"):
            tipe = "tanggal"
        kosong = round(s.isna().mean() * 100, 1)
        jenis, ds = desk[c]
        rows.append(dict(tabel=nama, kolom=c, tipe_data=tipe, jenis_kolom=jenis, persen_kosong=kosong,
                         jumlah_nilai_unik=s.nunique(), deskripsi=ds))
        md.append(f"| `{c}` | {tipe} | {jenis} | {kosong}% | {ds} |")
    md.append("")

pd.DataFrame(rows).to_csv(OUT / "data_dictionary.csv", index=False, encoding="utf-8-sig")

kepala = """# Data Dictionary: Reza Catering

Kamus data seluruh tabel yang dipakai dalam Data Science (data bersih, referensi menu, dan keluaran model). Seluruh data adalah **data simulasi**, bukan transaksi riil.

**Keterangan kolom Jenis:** `asli` = berasal dari data mentah (sudah dibersihkan), `turunan` = dihitung dalam proses cleaning atau feature engineering, `model` = keluaran pemodelan.
**Kolom Kosong** adalah persentase nilai kosong (NaN) pada file saat ini. Kolom diawali `flag_` bernilai True/False sebagai penanda kualitas data atau aturan bisnis.

## Relasi antartabel

- `booking_items_clean.booking_id` merujuk ke `bookings_clean.booking_id` (banyak item per booking).
- `bookings_clean.tanggal_acara` berelasi dengan `kalender_clean.tanggal`.
- `booking_items_clean.nama_item` mengacu ke `ref_menu_harga.nama_item`.
- `katalog_paket` dan `contoh_rekomendasi` merujuk ke `skema` dan `paket` pada `bookings_clean`.

## Daftar tabel

""" + "\n".join(f"- [{n}](#{n})" for _, n, k, _ in TABEL) + "\n\n"
(OUT / "DATA_DICTIONARY.md").write_text(kepala + "\n".join(md), encoding="utf-8")
print("OK", len(rows), "kolom,", len(TABEL), "tabel")
