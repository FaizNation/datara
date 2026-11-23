import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Calendar, ShieldCheck, Utensils, Heart, ArrowRight, CheckCircle2, Star, Clock, Users } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import StatusBadge from '../components/common/StatusBadge';

export default function LandingPage() {
  const { services, bundles, checkDateAvailability } = useCatering();

  // Highlight dates (e.g. upcoming weekend)
  const today = new Date();
  const sampleDateStr = '2026-12-12';
  const availability = checkDateAvailability(sampleDateStr);

  return (
    <div className="space-y-20 pb-20">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary via-navy-light to-primary text-white py-24 sm:py-32">
        <div className="absolute inset-0 opacity-15 mix-blend-overlay pointer-events-none bg-[radial-gradient(#eec063_1px,transparent_1px)] [background-size:24px_24px]"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 bg-primary-container/80 text-gold-light border border-gold-dark/40 px-4 py-1.5 rounded-full text-xs font-sans tracking-widest uppercase mb-2">
            <Sparkles className="w-3.5 h-3.5 text-gold-accent" />
            <span>Katering Pernikahan Mewah Surabaya • Sejak 2015</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white max-w-4xl mx-auto leading-tight">
            Kemewahan Rasa Autentik, <span className="italic text-gold-light font-normal">Ketenangan</span> Hari Bahagia.
          </h1>

          <p className="font-sans text-base sm:text-xl text-on-primary-container max-w-2xl mx-auto font-light leading-relaxed">
            Bukan sekadar katalog paket kaku. Dapatkan konfigurasi menu dinamis berbasis jumlah undangan dan anggaran Anda dengan garansi disiplin kuota maksimal 3 resepsi per hari.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/recommendation"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gold hover:bg-gold-dark text-navy-dark font-sans font-semibold text-base px-8 py-4 rounded shadow-lg hover:shadow-xl transition-all"
            >
              <Sparkles className="w-5 h-5 text-navy-dark" />
              <span>Simulasi & Rekomendasi Pintar</span>
            </Link>

            <Link
              to="/calendar"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 text-white font-sans font-medium text-base px-8 py-4 rounded backdrop-blur transition-all"
            >
              <Calendar className="w-5 h-5 text-gold-light" />
              <span>Cek Kalender Kuota Tanggal</span>
            </Link>
          </div>

          {/* Quick Metrics */}
          <div className="pt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto border-t border-white/15">
            <div className="p-4 rounded bg-primary-container/40 border border-gold-dark/20 text-center">
              <span className="font-serif text-2xl sm:text-3xl font-bold text-gold-light">Maks 3</span>
              <p className="text-xs text-on-primary-container uppercase tracking-wider mt-1">Kuota Resepsi / Hari</p>
            </div>
            <div className="p-4 rounded bg-primary-container/40 border border-gold-dark/20 text-center">
              <span className="font-serif text-2xl sm:text-3xl font-bold text-gold-light">100+</span>
              <p className="text-xs text-on-primary-container uppercase tracking-wider mt-1">Minimal Undangan</p>
            </div>
            <div className="p-4 rounded bg-primary-container/40 border border-gold-dark/20 text-center">
              <span className="font-serif text-2xl sm:text-3xl font-bold text-gold-light">100%</span>
              <p className="text-xs text-on-primary-container uppercase tracking-wider mt-1">Halal & Higienis</p>
            </div>
            <div className="p-4 rounded bg-primary-container/40 border border-gold-dark/20 text-center">
              <span className="font-serif text-2xl sm:text-3xl font-bold text-gold-light">Rp1 Juta</span>
              <p className="text-xs text-on-primary-container uppercase tracking-wider mt-1">DP Kunci Tanggal</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FASILITAS & FOOD TASTING UPDATE (Canonical Section from 78b4ee9a) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-surface-container-low border border-slate-border rounded-xl p-8 lg:p-12 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark uppercase tracking-wider bg-gold-soft px-3 py-1 rounded">
              <Utensils className="w-4 h-4 text-gold-dark" />
              <span>Sesi Icip Rasa Eksklusif (Gratis)</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl text-primary font-bold">
              Food Tasting di Rumah Produksi Higienis Banyu Urip
            </h2>
            <p className="text-sm sm:text-base text-slate-muted leading-relaxed">
              Kami percaya bahwa kepercayaan keluarga pengantin berakar dari rasa. Kunjungi Rumah Produksi kami di 
              <strong className="text-primary"> Jl. Banyu Urip Lor IIIC No. 4, Surabaya</strong> setiap Sabtu & Minggu untuk mencicipi langsung olahan daging lapis legit, rendang Minang, zuppa soup hangat, serta es doger tradisional kami sebelum memutuskan.
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-on-surface pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Konsultasi tatap muka gratis</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Uji coba porsi dan display meja</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Sertifikasi Dapur Higienis Dinkes</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Penyesuaian resep bumbu keluarga</span>
              </li>
            </ul>
            <div className="pt-4">
              <a
                href="https://wa.me/6281234567890?text=Halo%20Reza%20Catering,%20saya%20ingin%20jadwalkan%20Food%20Tasting"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-medium px-6 py-3 rounded transition-colors"
              >
                <span>Jadwalkan Sesi Tasting via WhatsApp</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-lg overflow-hidden shadow-lg border-2 border-gold-dark/20">
              <img
                src="https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80"
                alt="Food Tasting Reza Catering"
                className="w-full h-80 object-cover"
              />
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 text-white">
                <p className="font-serif text-lg font-semibold">Rumah Produksi & Kitchen Studio</p>
                <p className="text-xs text-gold-light">Jl. Banyu Urip Lor IIIC No. 4, Surabaya</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DYNAMIC PRICING & RECOMMENDATION VALUE PROP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <StatusBadge type="luxury" label="Transparansi & Akurasi" />
          <h2 className="font-serif text-3xl sm:text-5xl text-primary font-bold">
            Dari Harga Tetap Menuju Dynamic Recommendation
          </h2>
          <p className="text-sm sm:text-base text-slate-muted">
            Sistem kami menghitung porsi secara ilmiah menggunakan formula tamu undangan: 
            <span className="font-mono bg-surface-container px-2 py-0.5 rounded text-primary font-medium text-xs sm:text-sm">
              Wedding: G = Undangan × 2 × 0.8
            </span>
            . Anda mendapatkan harga riil per porsi tanpa biaya siluman.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Konfigurasi Standar */}
          <div className="bg-surface-container-lowest border border-slate-border rounded-lg p-6 space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded bg-primary/10 flex items-center justify-center text-primary">
              <Utensils className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-bold text-primary">Konfigurasi Standar</h3>
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
              1 Prasmanan + 2 Gubokan Joglo
            </p>
            <p className="text-sm text-slate-muted">
              Pilihan paling seimbang untuk resepsi pernikahan gedung formal. Menyajikan hidangan prasmanan lengkap disertai dua jenis pondokan gubokan favorit tamu.
            </p>
            <div className="pt-2">
              <Link
                to="/recommendation"
                className="text-primary font-semibold text-sm hover:text-gold-dark flex items-center gap-1"
              >
                Simulasikan Pilihan Ini <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Konfigurasi Hemat */}
          <div className="bg-surface-container-lowest border border-slate-border rounded-lg p-6 space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded bg-emerald-50 flex items-center justify-center text-emerald-800">
              <Sparkles className="w-6 h-6 text-emerald-700" />
            </div>
            <h3 className="font-serif text-xl font-bold text-primary">Konfigurasi Hemat</h3>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              1 Prasmanan + 1 Gubokan Joglo
            </p>
            <p className="text-sm text-slate-muted">
              Dirancang untuk efisiensi anggaran tanpa mengorbankan kualitas dan kelezatan hidangan. Satu buffet utama bernutrisi dengan pelengkap satu gubokan kuah/dessert.
            </p>
            <div className="pt-2">
              <Link
                to="/recommendation"
                className="text-primary font-semibold text-sm hover:text-gold-dark flex items-center gap-1"
              >
                Simulasikan Pilihan Ini <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Paket Bundling All-in */}
          <div className="bg-surface-container-lowest border-2 border-gold-dark/40 rounded-lg p-6 space-y-4 shadow-sm hover:shadow-md transition-shadow relative">
            <div className="absolute top-4 right-4">
              <StatusBadge type="bestseller" label="All-In Praktis" />
            </div>
            <div className="w-12 h-12 rounded bg-gold-soft flex items-center justify-center text-gold-dark">
              <Star className="w-6 h-6 text-gold-dark" />
            </div>
            <h3 className="font-serif text-xl font-bold text-primary">Paket Bundling Sahaja & Kencana</h3>
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
              Mulai Rp15.000.000 (Kapasitas 200 Undangan)
            </p>
            <p className="text-sm text-slate-muted">
              Bagi Anda yang menyukai paket komplit siap saji termasuk dekorasi meja buffet dan pramusaji seragam dengan harga tetap katalog.
            </p>
            <div className="pt-2">
              <Link
                to="/packages"
                className="text-primary font-semibold text-sm hover:text-gold-dark flex items-center gap-1"
              >
                Lihat Detail Bundling <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DISIPLIN KUOTA KALENDER PREVIEW */}
      <section className="bg-primary text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 bg-primary-container text-gold-light px-3 py-1 rounded text-xs uppercase tracking-wider border border-gold-dark/30">
                <Clock className="w-3.5 h-3.5 text-gold-accent" />
                <span>Aturan Kapasitas Terbatas</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold">
                Maksimal 3 Booking Confirmed Per Tanggal
              </h2>
              <p className="text-sm sm:text-base text-on-primary-container leading-relaxed">
                Reza Catering menolak menerima order tak terbatas demi mengejar omzet. Setiap tanggal acara kami kunci maksimal 3 resepsi demi memastikan makanan sampai di gedung dalam kondisi hangat, higienis, dan terpasang rapi 2 jam sebelum tamu tiba.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                  <span>Tersedia (&lt; 3 Kuota)</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                  <span>Penuh (3/3 Kuota Terisi)</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                  <span>Sisa 1 Slot Terakhir</span>
                </div>
              </div>
              <div className="pt-4">
                <Link
                  to="/calendar"
                  className="inline-flex items-center gap-2 bg-gold hover:bg-gold-dark text-navy-dark font-semibold text-sm px-6 py-3 rounded transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Buka Kalender Kuota 1 Tahun</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white text-on-surface p-6 rounded-lg shadow-xl border border-slate-border">
              <div className="flex items-center justify-between pb-4 border-b border-slate-border">
                <div>
                  <h4 className="font-serif font-bold text-primary">Simulasi Status Tanggal</h4>
                  <p className="text-xs text-slate-muted">Contoh tanggal resepsi: 12 Desember 2026</p>
                </div>
                <StatusBadge
                  type={availability.status === 'full' ? 'full' : 'limited'}
                  label={availability.status === 'full' ? 'Penuh (3/3)' : `Sisa ${availability.remainingSlots} Kuota`}
                />
              </div>

              <div className="py-4 space-y-2 text-xs text-slate-muted">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Slot Terkonfirmasi:</span>
                  <span className="font-semibold text-primary">{availability.confirmedCount} dari 3 Kuota</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Status Ketersediaan:</span>
                  <span className={`font-semibold ${availability.isAvailable ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {availability.isAvailable ? 'Dapat Diproses Booking' : 'Mohon Pilih Tanggal Lain'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Down Payment (DP) Minimal:</span>
                  <span className="font-semibold text-primary">Rp1.000.000</span>
                </div>
              </div>

              <Link
                to="/calendar"
                className="w-full mt-2 inline-flex items-center justify-center gap-1.5 bg-surface-container hover:bg-surface-container-high text-primary text-xs font-semibold py-2.5 rounded transition-colors"
              >
                Lihat Kalender Lengkap
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PRASMANAN SHOWCASE TEASER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-gold-dark uppercase tracking-wider">
              Katalog Pilihan
            </span>
            <h2 className="font-serif text-3xl font-bold text-primary">
              Pilihan Paket Prasmanan Utama
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1 text-primary font-semibold text-sm hover:text-gold-dark"
          >
            <span>Lihat Seluruh Menu & Brosur</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gold-dark bg-gold-soft px-2.5 py-0.5 rounded">
                    {item.badge}
                  </span>
                  <span className="text-xs text-slate-muted">Min {item.min_portions} Pax</span>
                </div>
                <h3 className="font-serif text-lg font-bold text-primary leading-snug">
                  {item.name}
                </h3>
                <div className="text-2xl font-extrabold text-primary font-sans">
                  Rp{item.price_per_portion.toLocaleString('id-ID')}
                  <span className="text-xs font-normal text-slate-muted"> / porsi</span>
                </div>
                <p className="text-xs text-slate-muted leading-relaxed line-clamp-2">
                  {item.description}
                </p>

                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-semibold text-primary mb-1">Sudah Termasuk:</p>
                  <ul className="text-xs text-slate-muted space-y-1">
                    {item.menu_inclusions.slice(0, 4).map((inc, i) => (
                      <li key={i} className="flex items-center gap-1.5 truncate">
                        <span className="w-1 h-1 rounded-full bg-gold-dark"></span>
                        <span className="truncate">{inc}</span>
                      </li>
                    ))}
                    {item.menu_inclusions.length > 4 && (
                      <li className="text-[11px] text-gold-dark italic">
                        + {item.menu_inclusions.length - 4} menu lainnya...
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="p-4 bg-surface-container-low border-t border-slate-border">
                <Link
                  to="/recommendation"
                  className="w-full inline-flex items-center justify-center gap-1 bg-primary hover:bg-navy-dark text-white text-xs font-medium py-2 rounded transition-colors"
                >
                  <span>Pilih di Rekomendasi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. CALL TO ACTION BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-primary via-navy-light to-primary text-white rounded-xl p-8 sm:p-12 text-center space-y-6 relative overflow-hidden">
          <h2 className="font-serif text-3xl sm:text-5xl font-bold max-w-3xl mx-auto leading-snug">
            Rencanakan Sajian Resepsi Idaman Anda Bersama Reza Catering
          </h2>
          <p className="font-sans text-sm sm:text-base text-on-primary-container max-w-xl mx-auto">
            Hanya butuh 2 menit untuk mengisi jumlah undangan dan budget Anda, sistem kami akan menyusunkan konfigurasi menu paling optimal.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-2 bg-gold hover:bg-gold-dark text-navy-dark font-semibold text-base px-8 py-3.5 rounded shadow transition-all"
            >
              <Sparkles className="w-5 h-5 text-navy-dark" />
              <span>Mulai Rekomendasi Sekarang</span>
            </Link>
            <a
              href="https://wa.me/6281234567890?text=Halo%20Reza%20Catering,%20saya%20ingin%20tanya%20paket%20catering"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-base px-6 py-3.5 rounded transition-colors"
            >
              <span>Tanya Customer Service</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
