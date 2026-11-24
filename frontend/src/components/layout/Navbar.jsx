import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Calendar, Sparkles, Phone, ShieldCheck, Utensils } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { adminUser } = useCatering();

  const navLinks = [
    { label: 'Beranda', to: '/' },
    { label: 'Menu & Brosur', to: '/menu' },
    { label: 'Rekomendasi Pintar', to: '/recommendation', highlight: true },
    { label: 'Kalender Kuota', to: '/calendar' },
    { label: 'Paket Bundling', to: '/packages' },
    { label: 'Cara Pesan & DP', to: '/cara-pesan' },
    { label: 'Testimoni', to: '/testimoni' },
    { label: 'FAQ', to: '/faq' },
  ];

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-50 glass-header border-b border-gold-dark/20 transition-all duration-300">
      {/* Top Banner: Operational Notice & Halal Guarantee */}
      <div className="bg-primary text-gold-light text-[11px] sm:text-xs py-1.5 px-4 text-center font-sans tracking-widest uppercase flex items-center justify-center gap-3">
        <span className="flex items-center gap-1 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-gold-accent" />
          100% Halal & Bersertifikat
        </span>
        <span className="hidden md:inline text-gold-dark">•</span>
        <span className="hidden md:inline">
          Disiplin Higienis: Kuota Maksimal 3 Acara Per Tanggal
        </span>
        <span className="hidden sm:inline text-gold-dark">•</span>
        <a
          href="https://wa.me/6281234567890?text=Halo%20Reza%20Catering,%20saya%20ingin%20konsultasi%20acara"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-white transition-colors"
        >
          WhatsApp Hotline: 0812-3456-7890
        </a>
      </div>

      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link to="/" className="flex flex-col group">
            <span className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-primary group-hover:text-gold-dark transition-colors">
              REZA CATERING
            </span>
            <span className="text-[10px] sm:text-[11px] font-sans font-medium tracking-[0.25em] text-slate-muted uppercase">
              Surabaya • Wedding & Event
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3 py-1.5 rounded text-sm transition-all duration-200 ${
                  isActive(link.to)
                    ? 'font-semibold text-primary border-b-2 border-gold-accent'
                    : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                } ${link.highlight ? 'text-amber-800 font-medium' : ''}`}
              >
                {link.highlight && (
                  <Sparkles className="inline-block w-3.5 h-3.5 mr-1 text-gold-accent" />
                )}
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right Action & Admin Portal Link */}
          <div className="hidden sm:flex items-center gap-3">
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded shadow-sm hover:shadow transition-all border border-gold-dark/40"
            >
              <Sparkles className="w-4 h-4 text-gold-accent" />
              <span>Hitung Rekomendasi</span>
            </Link>

            <Link
              to={adminUser ? "/admin" : "/admin/login"}
              className="p-2 text-slate-muted hover:text-primary rounded hover:bg-surface-container transition-colors"
              title={adminUser ? "Dashboard Admin (Login Aktif)" : "Login Khusus Admin"}
            >
              <span className="material-symbols-outlined text-[20px]">
                {adminUser ? 'admin_panel_settings' : 'lock'}
              </span>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2">
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-1 bg-primary text-white text-xs px-2.5 py-1.5 rounded"
            >
              <Sparkles className="w-3.5 h-3.5 text-gold-accent" />
              <span>Pintar</span>
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded text-primary hover:bg-surface-container-low focus:outline-none"
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="lg:hidden bg-surface border-b border-slate-border px-4 pt-2 pb-6 space-y-1 shadow-lg animate-fadeIn">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2.5 rounded text-base ${
                isActive(link.to)
                  ? 'bg-surface-container font-semibold text-primary border-l-4 border-gold-accent'
                  : 'text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {link.highlight && (
                <Sparkles className="inline-block w-4 h-4 mr-2 text-gold-accent" />
              )}
              {link.label}
            </Link>
          ))}

          <div className="pt-4 border-t border-slate-border flex flex-col gap-2">
            <Link
              to="/calendar"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded border border-primary text-primary text-sm font-medium"
            >
              <Calendar className="w-4 h-4" />
              <span>Cek Kuota Kalender Tanggal</span>
            </Link>
            <Link
              to={adminUser ? "/admin" : "/admin/login"}
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2 px-4 text-xs text-slate-muted"
            >
              <span className="material-symbols-outlined text-sm">lock</span>
              <span>{adminUser ? 'Panel Admin Reza Catering' : 'Login Khusus Admin'}</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
