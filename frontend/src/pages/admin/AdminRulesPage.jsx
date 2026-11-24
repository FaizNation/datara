import React from 'react';
import { Sliders, CheckCircle2, ShieldCheck, Cpu, Code2 } from 'lucide-react';

export default function AdminRulesPage() {
  const rules = [
    {
      id: 'RULE-01',
      name: 'Validasi Jumlah Undangan Minimal',
      condition: 'U < 100',
      action: 'Tolak pengajuan rekomendasi & tampilkan pesan error',
      status: 'Aktif (Kunci PRD 3.1)'
    },
    {
      id: 'RULE-02',
      name: 'Formula Estimasi Kehadiran Tamu (G)',
      condition: 'Pernikahan (Wedding): G = U × 2 × 0.8 | Non-Wedding: G = U × 2',
      action: 'Menghitung porsi kebutuhan sajian prasmanan dan gubokan secara otomatis',
      status: 'Aktif (Kunci PRD 3.1)'
    },
    {
      id: 'RULE-03',
      name: 'Penyusunan Konfigurasi Standar',
      condition: 'Preferensi mencakup Buffet & Joglo',
      action: 'Generate 1 Prasmanan Utama + 2 Gubokan Joglo (Porsi = G)',
      status: 'Aktif (Kunci PRD 3.3)'
    },
    {
      id: 'RULE-04',
      name: 'Penyusunan Konfigurasi Hemat',
      condition: 'Preferensi mencakup Buffet & Joglo',
      action: 'Generate 1 Prasmanan Utama + 1 Gubokan Joglo (Porsi = G)',
      status: 'Aktif (Kunci PRD 3.3)'
    },
    {
      id: 'RULE-05',
      name: 'Penyusunan Konfigurasi Joglo Only',
      condition: 'Preferensi Joglo aktif',
      action: 'Generate 3 Pondok Joglo tematik (Porsi = G)',
      status: 'Aktif (Kunci PRD 3.3)'
    },
    {
      id: 'RULE-06',
      name: 'Evaluasi Kapasitas Bundling',
      condition: 'B.max_invitations >= U',
      action: 'Bandingkan kapasitas bundling terhadap jumlah undangan U, bukan porsi G',
      status: 'Aktif (Kunci PRD 3.4)'
    },
    {
      id: 'RULE-07',
      name: 'Pemisahan Rekomendasi Sesuai Budget',
      condition: 'TotalBiaya <= Budget',
      action: 'Masukkan ke Kelompok A (Sesuai Budget), urutkan ascending total biaya',
      status: 'Aktif (Kunci PRD 3.5)'
    },
    {
      id: 'RULE-08',
      name: 'Pemisahan Alternatif di Atas Budget',
      condition: 'TotalBiaya > Budget',
      action: 'Masukkan ke Kelompok B (Alternatif), urutkan ascending selisih (Total - Budget)',
      status: 'Aktif (Kunci PRD 3.5)'
    },
    {
      id: 'RULE-09',
      name: 'Batas Kuota Booking Kalender',
      condition: 'Confirmed Bookings >= 3 pada tanggal yang sama',
      action: 'Kunci tanggal menjadi FULLY BOOKED (Penuh 3/3), tolak pemesanan baru',
      status: 'Aktif (Kunci PRD 3.6)'
    },
    {
      id: 'RULE-10',
      name: 'Ketentuan Down Payment (DP)',
      condition: 'DP < Rp1.000.000 atau DP > TotalBiaya',
      action: 'Tolak form pembayaran DP',
      status: 'Aktif (Kunci PRD 3.7)'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Aturan Inferensi & Knowledge-Based Recommendation
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Daftar aturan Forward Chaining yang mengendalikan kalkulasi porsi, pemisahan budget, dan kuota pemesanan.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 bg-surface-container border-b flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-bold text-primary">
            <Cpu className="w-4 h-4 text-gold-dark" />
            <span>Forward Chaining Rule-Base Engine (10 Rules Active)</span>
          </div>
          <span className="text-[11px] bg-emerald-100 text-emerald-800 font-semibold px-2.5 py-0.5 rounded-full">
            All Rules Verified
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {rules.map((rule) => (
            <div key={rule.id} className="p-5 hover:bg-slate-50 transition-colors space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary bg-surface-container px-2 py-0.5 rounded">
                    {rule.id}
                  </span>
                  <h4 className="font-serif font-bold text-primary text-sm sm:text-base">
                    {rule.name}
                  </h4>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700">
                  {rule.status}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                <div className="p-3 rounded bg-surface-container-low border border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    IF (Kondisi Evaluasi):
                  </span>
                  <code className="text-primary font-mono font-medium">{rule.condition}</code>
                </div>

                <div className="p-3 rounded bg-surface-container-low border border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    THEN (Aksi / Hasil Inferensi):
                  </span>
                  <p className="text-slate-700">{rule.action}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
