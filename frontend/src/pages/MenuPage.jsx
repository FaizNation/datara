import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, CheckCircle2, ArrowRight, Calculator } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { DEFAULT_MENU_FALLBACK_IMAGE } from '../services/cateringApi';

export default function MenuPage() {
  const { services, jogloMenus } = useCatering();
  const [activeTab, setActiveTab] = useState('prasmanan'); // 'prasmanan' | 'joglo'
  const [simulatedPortions, setSimulatedPortions] = useState(200);

  return (
    <div className="py-12 bg-surface-container-low min-h-screen space-y-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Katalog Menu & Brosur Interaktif
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">
            Transparansi harga per porsi berbasis katalog dinamis. Anda dapat mensimulasikan subtotal biaya prasmanan maupun pondok gubokan joglo secara real-time.
          </p>
        </div>

        {/* Portion Simulator Bar */}
        <div className="p-4 sm:p-6 rounded-xl bg-white border border-slate-border shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded bg-primary text-gold-light">
              <Calculator className="w-5 h-5 text-gold-accent" />
            </div>
            <div>
              <p className="text-xs font-bold text-primary uppercase">Simulator Porsi Mandiri</p>
              <p className="text-xs text-slate-muted">
                Geser slider untuk melihat estimasi subtotal biaya langsung pada kartu menu:
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <input
              type="range"
              min="100"
              max="1000"
              step="50"
              value={simulatedPortions}
              onChange={(e) => setSimulatedPortions(Number(e.target.value))}
              className="w-48 sm:w-64 accent-primary cursor-pointer"
            />
            <span className="font-sans tabular-nums text-lg font-extrabold text-primary whitespace-nowrap">
              {simulatedPortions} Porsi
            </span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex justify-center border-b border-slate-border">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('prasmanan')}
              className={`pb-4 px-4 text-sm font-semibold transition-all border-b-2 ${
                activeTab === 'prasmanan'
                  ? 'border-primary text-primary font-bold'
                  : 'border-transparent text-slate-muted hover:text-primary'
              }`}
            >
              Paket Prasmanan Utama ({services.length})
            </button>
            <button
              onClick={() => setActiveTab('joglo')}
              className={`pb-4 px-4 text-sm font-semibold transition-all border-b-2 ${
                activeTab === 'joglo'
                  ? 'border-primary text-primary font-bold'
                  : 'border-transparent text-slate-muted hover:text-primary'
              }`}
            >
              Gubokan Joglo & Pondokan ({jogloMenus.length})
            </button>
          </div>
        </div>

        {/* PRASMANAN SECTION */}
        {activeTab === 'prasmanan' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {services.map((item) => {
              const subtotal = simulatedPortions * item.price_per_portion;
              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {item.image && (
                      <div className="h-48 overflow-hidden bg-surface-container">
                        <img
                          src={item.image}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                          }}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <div className="p-6 sm:p-8 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-2xl font-bold text-primary">
                          {item.name}
                        </h3>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-muted block">Harga Satuan:</span>
                        <span className="font-sans tabular-nums text-2xl font-extrabold text-primary">
                          Rp{item.price_per_portion.toLocaleString('id-ID')}
                        </span>
                        <span className="text-xs text-slate-muted"> / porsi</span>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-muted leading-relaxed">
                      {item.description}
                    </p>

                    {/* Simulated Subtotal Box */}
                    <div className="p-3 bg-surface-container rounded-lg flex items-center justify-between text-xs">
                      <span className="text-slate-muted">
                        Simulasi untuk <strong>{simulatedPortions} porsi</strong>:
                      </span>
                      <span className="font-sans tabular-nums text-sm font-extrabold text-primary">
                        Rp{subtotal.toLocaleString('id-ID')}
                      </span>
                    </div>

                    {/* Menu Inclusions List */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        Komposisi Sajian Lengkap:
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-on-surface">
                        {item.menu_inclusions.map((inc, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    </div>
                  </div>

                  <div className="px-6 sm:px-8 pb-6 sm:pb-8 pt-4 border-t border-slate-border">
                    <Link
                      to={`/recommendation?menuId=${encodeURIComponent(item.menu_id || item.id)}&menuName=${encodeURIComponent(item.name)}&serviceType=buffet&portions=${simulatedPortions}`}
                      className="w-full inline-flex items-center justify-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs sm:text-sm font-semibold py-3 rounded-lg transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-gold-accent" />
                      <span>Gunakan di Form Rekomendasi</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* JOGLO SECTION */}
        {activeTab === 'joglo' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {jogloMenus.map((joglo) => {
              const subtotal = simulatedPortions * joglo.price_per_portion;
              return (
                <div
                  key={joglo.id}
                  className="bg-white border border-slate-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="h-44 overflow-hidden relative">
                      <img
                        src={joglo.image || DEFAULT_MENU_FALLBACK_IMAGE}
                        alt={joglo.name}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2.5 left-2.5 bg-black/70 backdrop-blur text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                        {joglo.category}
                      </span>
                    </div>

                    <div className="p-4 space-y-2">
                      <h4 className="font-serif text-base font-bold text-primary">
                        {joglo.name}
                      </h4>
                      <p className="text-xs text-slate-muted leading-relaxed line-clamp-2">
                        {joglo.description}
                      </p>

                      <div className="pt-2 flex items-baseline justify-between border-t border-slate-100">
                        <span className="text-[11px] text-slate-muted">Harga Porsi:</span>
                        <span className="font-sans tabular-nums text-lg font-extrabold text-primary">
                          Rp{joglo.price_per_portion.toLocaleString('id-ID')}
                        </span>
                      </div>

                      <div className="p-2 bg-surface-container rounded text-[11px] flex justify-between text-slate-muted">
                        <span>{simulatedPortions} porsi:</span>
                        <span className="font-sans tabular-nums font-bold text-primary">Rp{subtotal.toLocaleString('id-ID')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-surface-container-low border-t border-slate-border">
                    <Link
                      to={`/recommendation?menuId=${encodeURIComponent(joglo.menu_id || joglo.id)}&menuName=${encodeURIComponent(joglo.name)}&serviceType=joglo&portions=${simulatedPortions}`}
                      className="w-full inline-flex items-center justify-center gap-1 bg-white hover:bg-primary hover:text-white border border-primary text-primary text-xs font-semibold py-2 rounded transition-colors"
                    >
                      <span>Pilih di Rekomendasi</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
