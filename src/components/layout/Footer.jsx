import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, ShieldCheck, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-primary text-white pt-16 pb-12 border-t border-gold-dark/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Col 1: Brand Info */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <span className="font-serif text-3xl font-bold tracking-tight text-white">
                REZA CATERING
              </span>
              <p className="text-xs font-sans tracking-[0.2em] text-gold-light uppercase mt-1">
                Eksklusif • Higienis • Berkah
              </p>
            </div>
            <p className="text-sm text-on-primary-container leading-relaxed">
              Spesialis tata boga pernikahan dan resepsi berkelas di Surabaya & sekitarnya. 
              Berkomitmen menyajikan cita rasa autentik Nusantara dengan disiplin kuota maksimal 3 acara per tanggal untuk menjaga mutu dan kesegaran terbaik.
            </p>
            <div className="pt-2 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 bg-primary-container text-gold-light text-xs px-3 py-1 rounded border border-gold-dark/30">
                <ShieldCheck className="w-4 h-4 text-gold-accent" />
                100% Halal MUI Certified
              </span>
            </div>
          </div>

          {/* Col 2: Navigasi Cepat */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-serif text-lg text-gold-light font-semibold tracking-wide border-b border-primary-container pb-2">
              Layanan & Sistem
            </h4>
            <ul className="space-y-2 text-sm text-on-primary-container">
              <li>
                <Link to="/menu" className="hover:text-gold-light transition-colors">
                  Katalog Prasmanan & Joglo
                </Link>
              </li>
              <li>
                <Link to="/packages" className="hover:text-gold-light transition-colors">
                  Paket Bundling Sahaja & Kencana
                </Link>
              </li>
              <li>
                <Link to="/recommendation" className="hover:text-gold-light transition-colors font-medium text-gold-light">
                  Sistem Rekomendasi Pintar (AI)
                </Link>
              </li>
              <li>
                <Link to="/calendar" className="hover:text-gold-light transition-colors">
                  Kalender Kuota & Kunci Tanggal
                </Link>
              </li>
              <li>
                <Link to="/cara-pesan" className="hover:text-gold-light transition-colors">
                  Cara Pesan & Skema DP Resmi
                </Link>
              </li>
              <li>
                <Link to="/testimoni" className="hover:text-gold-light transition-colors">
                  Galeri & Testimoni Pengantin
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-gold-light transition-colors">
                  FAQ & Tanya Jawab
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Lokasi Operasional */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-serif text-lg text-gold-light font-semibold tracking-wide border-b border-primary-container pb-2">
              Lokasi Operasional
            </h4>
            <div className="space-y-3 text-sm text-on-primary-container">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-accent shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-white text-xs uppercase tracking-wider">
                    Kantor Utama
                  </p>
                  <p className="text-xs text-on-primary-container">
                    Jl. Simo Rukun IV/17, Surabaya, Jawa Timur
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-accent shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-white text-xs uppercase tracking-wider">
                    Dapur Produksi & Food Tasting
                  </p>
                  <p className="text-xs text-on-primary-container">
                    Jl. Banyu Urip Lor IIIC No. 4, Surabaya
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <Phone className="w-4 h-4 text-gold-accent shrink-0" />
                <span className="text-xs">Hotline: 0812-3456-7890</span>
              </div>
            </div>
          </div>

          {/* Col 4: Sosial Media & Admin */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-serif text-lg text-gold-light font-semibold tracking-wide border-b border-primary-container pb-2">
              Media Sosial
            </h4>
            <div className="space-y-2 text-sm text-on-primary-container">
              <a
                href="https://instagram.com/official_catering_reza"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-gold-light transition-colors text-xs"
              >
                <span className="material-symbols-outlined text-[16px] text-gold-accent">photo_camera</span>
                <span>@official_catering_reza</span>
              </a>
              <a
                href="https://tiktok.com/@cateringsurabayareza"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-gold-light transition-colors text-xs"
              >
                <span className="material-symbols-outlined text-[16px] text-gold-accent">videocam</span>
                <span>@cateringsurabayareza</span>
              </a>
            </div>

            <div className="pt-4 border-t border-primary-container/40">
              <Link
                to="/admin/login"
                className="text-[11px] text-on-primary-container/60 hover:text-gold-light flex items-center gap-1 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">lock</span>
                Portal Admin Internal
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-primary-container/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-primary-container/80">
          <p>© {new Date().getFullYear()} Reza Catering Surabaya. Hak Cipta Dilindungi Undang-Undang.</p>
          <p className="text-gold-light tracking-widest uppercase text-[10px] sm:text-xs">
            Bespoke Wedding & Milestone Catering
          </p>
        </div>
      </div>
    </footer>
  );
}
