import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, AlertTriangle, Sparkles, Calendar, Info, ChevronRight, Check } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import StatusBadge from '../components/common/StatusBadge';
import BookingStepper from '../components/common/BookingStepper';

export default function RecommendationResultsPage() {
  const navigate = useNavigate();
  const { recommendationResult, setSelectedConfig, jogloMenus } = useCatering();

  // If accessed directly without running recommendation, redirect back to form
  if (!recommendationResult || !recommendationResult.event_summary) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-primary">Data Rekomendasi Belum Tersedia</h2>
        <p className="text-sm text-slate-muted">Silakan isi form kebutuhan acara Anda terlebih dahulu.</p>
        <Link
          to="/recommendation"
          className="inline-flex items-center gap-2 bg-primary text-white text-sm px-6 py-2.5 rounded font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Form Rekomendasi</span>
        </Link>
      </div>
    );
  }

  const { event_summary, recommendations, message } = recommendationResult;
  const { within_budget = [], above_budget = [] } = recommendations;

  const handleSelectConfiguration = (config) => {
    setSelectedConfig({
      ...config,
      event_summary
    });
    // Navigate to calendar to pick target date
    navigate('/calendar', { state: { fromFlow: true } });
  };

  return (
    <div className="py-10 sm:py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <BookingStepper currentStep={2} />

        {/* Back Link & Title */}
        <div className="space-y-4">
          <Link
            to="/recommendation"
            className="inline-flex items-center gap-2 text-sm text-slate-muted hover:text-primary transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ubah Data Simulasi Acara</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
                Rekomendasi Konfigurasi Layanan
              </h1>
            </div>

            {/* Summary Pill */}
            <div className="bg-white border border-slate-border px-4 py-2.5 rounded-lg shadow-sm flex items-center gap-4 text-xs">
              <div>
                <span className="text-slate-muted block">Jenis Acara:</span>
                <span className="font-bold text-primary uppercase">
                  {event_summary.event_type === 'wedding' ? 'Pernikahan' : 'Non-Pernikahan'}
                </span>
              </div>
              <div className="border-l border-slate-border pl-4">
                <span className="text-slate-muted block">Undangan:</span>
                <span className="font-bold text-primary">{event_summary.invitation_quantity} Undangan</span>
              </div>
              <div className="border-l border-slate-border pl-4">
                <span className="text-slate-muted block">Estimasi Tamu:</span>
                <span className="font-bold text-emerald-800">{event_summary.estimated_attendees} Porsi</span>
              </div>
              <div className="border-l border-slate-border pl-4">
                <span className="text-slate-muted block">Anggaran (Budget):</span>
                <span className="font-bold text-primary">
                  Rp{event_summary.budget.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Status Message Banner */}
        <div
          className={`p-4 rounded-lg flex items-start gap-3 text-sm ${
            within_budget.length > 0
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border border-amber-200 text-amber-900'
          }`}
        >
          {within_budget.length > 0 ? (
            <CheckCircle className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-semibold">{within_budget.length > 0 ? 'Pilihan Ditemukan' : 'Perhatian Anggaran'}</p>
            <p>{message}</p>
          </div>
        </div>

        {/* SECTION 1: KELOMPOK A — SESUAI BUDGET */}
        {within_budget.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-border pb-3">
              <div>
                <h2 className="font-serif text-2xl font-bold text-primary flex items-center gap-2">
                  <span>Kelompok A — Sesuai Anggaran (Budget)</span>
                  <StatusBadge type="within_budget" label="Sesuai Budget" size="sm" />
                </h2>
                <p className="text-xs text-slate-muted mt-1">
                  Total biaya berada di bawah atau sama dengan alokasi anggaran Rp{event_summary.budget.toLocaleString('id-ID')}
                </p>
              </div>
              <span className="text-xs font-medium text-emerald-800">
                {within_budget.length} Pilihan
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {within_budget.map((rec) => (
                <RecommendationCard
                  key={rec.id}
                  recommendation={rec}
                  onSelect={handleSelectConfiguration}
                  isWithinBudget={true}
                />
              ))}
            </div>
          </div>
        )}

        {/* SECTION 2: KELOMPOK B — ALTERNATIF DI ATAS BUDGET */}
        {above_budget.length > 0 && (
          <div className="space-y-6 pt-4">
            <div className="flex items-center justify-between border-b border-slate-border pb-3">
              <div>
                <h2 className="font-serif text-2xl font-bold text-primary flex items-center gap-2">
                  <span>Kelompok B — Alternatif Pilihan di Atas Budget</span>
                  <StatusBadge type="above_budget" label="Di Atas Budget" size="sm" />
                </h2>
                <p className="text-xs text-slate-muted mt-1">
                  Pilihan yang memenuhi standar porsi namun membutuhkan penyesuaian anggaran (diurutkan berdasarkan selisih harga terendah)
                </p>
              </div>
              <span className="text-xs font-medium text-amber-800">
                {above_budget.length} Alternatif
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {above_budget.map((rec) => (
                <RecommendationCard
                  key={rec.id}
                  recommendation={rec}
                  onSelect={handleSelectConfiguration}
                  isWithinBudget={false}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Sub-component: RecommendationCard
function RecommendationCard({ recommendation, onSelect, isWithinBudget }) {
  const { title, subtitle, total_cost, components, explanation, difference_from_budget, is_bundle } = recommendation;

  return (
    <div className={`bg-white rounded-xl border-2 transition-all p-6 flex flex-col justify-between shadow-sm hover:shadow-md ${
      isWithinBudget
        ? 'border-emerald-300 ring-1 ring-emerald-100'
        : 'border-slate-border hover:border-slate-400'
    }`}>
      <div className="space-y-4">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
              {subtitle}
            </span>
            <h3 className="font-serif text-xl font-bold text-primary mt-0.5">
              {title}
            </h3>
          </div>
          {isWithinBudget ? (
            <StatusBadge type="within_budget" label="Sesuai Budget" />
          ) : (
            <StatusBadge
              type="above_budget"
              label={`+ Rp${difference_from_budget.toLocaleString('id-ID')}`}
            />
          )}
        </div>

        {/* Total Cost Display */}
        <div className="p-4 rounded-lg bg-surface-container flex items-baseline justify-between">
          <div>
            <span className="text-xs text-slate-muted block">Total Biaya Konfigurasi:</span>
            <span className="text-2xl sm:text-3xl font-extrabold text-primary font-sans tabular-nums">
              Rp{total_cost.toLocaleString('id-ID')}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-muted">
            {is_bundle ? 'Paket All-in' : 'Kalkulasi Dinamis'}
          </span>
        </div>

        {/* Components Breakdown */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Rincian Komponen Layanan:
          </p>
          <div className="space-y-2 text-xs sm:text-sm">
            {components.map((comp, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface-container-low border border-slate-100"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-dark shrink-0"></span>
                  <div className="truncate">
                    <span className="font-semibold text-primary">{comp.name}</span>
                    <span className="text-slate-muted ml-1.5 text-xs">({comp.type})</span>
                  </div>
                </div>
                {comp.price_per_portion > 0 && (
                  <span className="font-sans tabular-nums text-xs text-slate-muted font-semibold shrink-0">
                    {comp.portions} pax × Rp{comp.price_per_portion.toLocaleString('id-ID')}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Explanation */}
        <div className="p-3.5 rounded-lg bg-amber-50/60 border border-gold-dark/25 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
          <span className="font-semibold text-primary block mb-0.5 text-xs uppercase tracking-wide">Alasan Rekomendasi:</span>
          {explanation}
        </div>
      </div>

      {/* Select Action */}
      <div className="pt-6 border-t border-slate-border mt-4">
        <button
          onClick={() => onSelect(recommendation)}
          className={`w-full py-3 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
            isWithinBudget
              ? 'bg-primary hover:bg-navy-dark text-white shadow-sm'
              : 'bg-surface-container hover:bg-surface-container-high text-primary border border-slate-border'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Pilih Konfigurasi Ini & Kunci Tanggal</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
