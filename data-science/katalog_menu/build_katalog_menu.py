import re
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent

ref = pd.read_csv(ROOT / "dataset_reza_catering/ref_menu_harga.csv")
items = pd.read_csv(ROOT / "output_clean/booking_items_clean.csv")
book = pd.read_csv(ROOT / "output_clean/bookings_clean.csv", usecols=["booking_id", "status_booking"])


def rp(x):
    return "Rp" + f"{x:,.0f}".replace(",", ".")


def kelompok_sub(row):
    k, n = row.kategori, row.nama_item
    if k == "Prasmanan":
        return "Paket Prasmanan", ""
    if k == "Nasi Box / Menu Indonesia":
        return "Paket Nasi Box", "Nasi Box" if n.startswith("Nasi Box") else "Menu Indonesia"
    if k == "Menu Joglo":
        return "Menu Joglo", ""
    if k == "Nasi Tumpeng":
        return "Nasi Tumpeng", ""
    if k == "Kue / Snack Box":
        return "Kue & Snack Box", ""
    if k == "Paket Bundling":
        return "Paket Bundling", ""
    return "Menu Pilihan Prasmanan", k.split(" - ")[1]


ref[["kelompok", "sub_kategori"]] = ref.apply(lambda r: pd.Series(kelompok_sub(r)), axis=1)

# untuk item yang ada di data booking tetapi belum tercantum di brosur
tambahan = pd.DataFrame([
    dict(kategori="Menu Pilihan Prasmanan - Aneka Nasi", nama_item=n, harga_rp=float("nan"),
         satuan="termasuk harga paket", min_order=float("nan"),
         sumber="Data booking (belum tercantum di brosur)",
         kelompok="Menu Pilihan Prasmanan", sub_kategori="Aneka Nasi")
    for n in ["Nasi Putih", "Nasi Uduk"]])
cat = pd.concat([ref, tambahan], ignore_index=True)


koreksi = {"Gad-Ogado": "Gado-Gado", "Zup Azupa": "Zupa Zupa"} 
it = items.merge(book, on="booking_id")
it = it[it.status_booking == "Dikonfirmasi"].copy()
it["nama_item"] = it.nama_item.replace(koreksi)
pop = it.groupby("nama_item").booking_id.nunique().rename("jumlah_dipesan")
cat = cat.merge(pop, left_on="nama_item", right_index=True, how="left")
cat["jumlah_dipesan"] = cat.jumlah_dipesan.fillna(0).astype(int)

grup = cat.kelompok + "|" + cat.sub_kategori.where(cat.kelompok == "Menu Pilihan Prasmanan", "")
cat["peringkat_populer"] = cat.groupby(grup).jumlah_dipesan.rank(method="min", ascending=False).astype(int)
cat["populer"] = ((cat.peringkat_populer <= 3) & (cat.jumlah_dipesan > 0)).map({True: "Ya", False: "Tidak"})


satuan_pendek = {"per pax": "pax", "per box": "box", "per pcs": "pcs", "per ekor": "ekor", "per tumpeng": "tumpeng"}
cat["kapasitas_undangan"] = cat.satuan.str.extract(r"\((\d+) undangan\)")[0].astype("Int64")
cat["satuan"] = cat.satuan.str.replace(r"\s*\(\d+ undangan\)", "", regex=True)


def isi_bundling(s):
    if "Brosur 2025 hal.2 - " not in s:
        return ""
    bagian = s.split(" - ", 1)[1].split("; ")
    out = []
    for b in bagian:
        m = re.match(r"(.+?) (\d+) pax$", b)
        out.append(f"{m.group(1).replace('Joglo Rp', 'Menu Joglo Rp')} ({m.group(2)} pax)" if m else b)
    return "; ".join(out)


cat["isi_paket"] = cat.apply(lambda r: isi_bundling(r.sumber) if r.kelompok == "Paket Bundling" else "", axis=1)
cat["sumber"] = cat.sumber.str.split(" - ").str[0].str.replace(r"\s*\(bertanda mahkota\)", "", regex=True)


def harga_teks(r):
    if pd.isna(r.harga_rp):
        return "Termasuk harga paket prasmanan"
    s = f"{rp(r.harga_rp)} {r.satuan}"
    return s + (f" (untuk {r.kapasitas_undangan} undangan)" if pd.notna(r.kapasitas_undangan) else "")


def min_teks(r):
    if pd.isna(r.min_order):
        return ""
    u = satuan_pendek.get(r.satuan, "paket")
    return f"{int(r.min_order)} {u}"


def deskripsi(r):
    h, mo = harga_teks(r), min_teks(r)
    mo_t = f" Minimum order {mo}." if mo else ""
    if r.kelompok == "Paket Prasmanan":
        return (f"{r.nama_item} adalah paket prasmanan Reza Catering seharga {h}.{mo_t} "
                "Menu pilihan prasmanan sudah termasuk dalam harga paket.")
    if r.kelompok == "Paket Nasi Box":
        return f"{r.nama_item} adalah paket {r.sub_kategori.lower()} seharga {h}.{mo_t}"
    if r.kelompok == "Menu Joglo":
        return f"{r.nama_item} adalah menu joglo seharga {h}.{mo_t}"
    if r.kelompok == "Nasi Tumpeng":
        return f"{r.nama_item} seharga {h}.{mo_t}"
    if r.kelompok == "Kue & Snack Box":
        return f"{r.nama_item} adalah kue/snack box seharga {h}.{mo_t}"
    if r.kelompok == "Paket Bundling":
        return f"{r.nama_item} seharga {h}. Isi paket: {r.isi_paket}."
    return (f"{r.nama_item} adalah menu pilihan prasmanan kategori {r.sub_kategori} "
            "dan sudah termasuk dalam harga paket prasmanan.")


kunci_kel = {"Paket Prasmanan": "prasmanan buffet paket", "Paket Nasi Box": "nasi box nasi kotak paket",
             "Menu Joglo": "joglo menu joglo", "Nasi Tumpeng": "tumpeng nasi tumpeng",
             "Kue & Snack Box": "kue snack box camilan", "Paket Bundling": "bundling paket hemat lengkap",
             "Menu Pilihan Prasmanan": "menu pilihan prasmanan lauk"}


def kata_kunci(r):
    kk = [r.nama_item.lower(), kunci_kel[r.kelompok], r.sub_kategori.lower()]
    return " ".join(dict.fromkeys(" ".join(t for t in kk if t).split()))


cat["harga_teks"] = cat.apply(harga_teks, axis=1)
cat["min_order_teks"] = cat.apply(min_teks, axis=1)
cat["deskripsi"] = cat.apply(deskripsi, axis=1)
cat["kata_kunci"] = cat.apply(kata_kunci, axis=1)


urut = ["Paket Prasmanan", "Paket Nasi Box", "Menu Joglo", "Nasi Tumpeng", "Kue & Snack Box", "Paket Bundling",
        "Menu Pilihan Prasmanan"]
cat["_u"] = cat.kelompok.map(urut.index)
cat = cat.sort_values(["_u", "sub_kategori"], kind="stable").reset_index(drop=True)
cat.insert(0, "item_id", [f"M{i + 1:03d}" for i in range(len(cat))])
cat["min_order"] = cat.min_order.astype("Int64")
kolom = ["item_id", "kelompok", "sub_kategori", "nama_item", "harga_rp", "satuan", "min_order", "harga_teks",
         "min_order_teks", "kapasitas_undangan", "isi_paket", "jumlah_dipesan", "peringkat_populer", "populer",
         "deskripsi", "kata_kunci", "sumber"]
cat[kolom].to_csv(OUT / "katalog_menu.csv", index=False, encoding="utf-8-sig")
print(len(cat), "item;", cat.populer.eq("Ya").sum(), "ditandai populer")
