import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Users, DollarSign, Calendar, Info, CheckCircle2, AlertCircle, ArrowRight, Heart, Utensils, Soup, Package } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { calculateEstimatedAttendees } from '../services/recommendationEngine';
import BookingStepper from '../components/common/BookingStepper';

export default function RecommendationFormPage() {
  const navigate = useNavigate();
  const { runRecommendation } = useCatering();

  const [eventType, setEventType] = useState('wedding');
  const [invitations, setInvitations] = useState(200);
  const [budget, setBudget] = useState(15000000);
  const [preferences, setPreferences] = useState(['buffet', 'joglo', 'bundle']);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live calculation of attendees (PRD 3.1)
  const estimatedAttendees = calculateEstimatedAttendees(eventType, invitations);

  const togglePreference = (pref) => {
    if (preferences.includes(pref)) {
      if (preferences.length > 1) {
        setPreferences(preferences.filter((p) => p !== pref));
      }
    } else {
      setPreferences([...preferences, pref]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (invitations < 100) {
      setError('Jumlah undangan minimal adalah 100 undangan sesuai ketentuan Reza Catering.');
      return;
    }
    if (budget < 1000000) {
      setError('Silakan masukkan anggaran yang realistis untuk pemesanan catering.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const result = await runRecommendation({
        eventType,
        invitations,
        budget,
        preferences
      });

      if (result.success) {
        navigate('/recommendation/results');
      } else {
        setError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 sm:py-14 bg-surface-container-low min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <BookingStepper currentStep={1} />

        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Form Kebutuhan Acara & Simulasi
          </h1>
          <p className="font-sans text-sm sm:text-base text-slate-muted max-w-xl mx-auto">
            Masukkan data undangan dan anggaran Anda. Sistem inferensi kami akan menghitung kebutuhan porsi riil dan menyusun rekomendasi konfigurasi terbaik.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Perhatian</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Card Form */}
        <div className="bg-white border border-slate-border rounded-xl shadow-md p-6 sm:p-10 space-y-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* 1. Jenis Acara */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                1. Pilih Jenis Acara
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setEventType('wedding')}
                  className={`p-4 rounded-lg border-2 text-left flex items-start gap-3 transition-all ${
                    eventType === 'wedding'
                      ? 'border-primary bg-surface-container text-primary font-semibold shadow-sm'
                      : 'border-slate-border hover:border-slate-400 text-slate-muted'
                  }`}
                >
                  <Heart className="w-6 h-6 text-gold-dark mt-0.5 shrink-0" />
                  <div>
                    <p className="text-base text-primary">Resepsi Pernikahan (Wedding)</p>
                    <p className="text-xs text-slate-muted mt-1">
                      Formula kehadiran: Undangan × 2 × 0.8 (mengakomodir pasangan & tingkat kehadiran 80%)
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEventType('non_wedding')}
                  className={`p-4 rounded-lg border-2 text-left flex items-start gap-3 transition-all cursor-pointer ${
                    eventType === 'non_wedding'
                      ? 'border-primary bg-surface-container text-primary font-semibold shadow-sm'
                      : 'border-slate-border hover:border-slate-400 text-slate-muted'
                  }`}
                >
                  <Calendar className="w-6 h-6 text-gold-dark mt-0.5 shrink-0" />
                  <div>
                    <p className="text-base text-primary">Non-Pernikahan (Syukuran / Corporate)</p>
                    <p className="text-xs text-slate-muted mt-1">
                      Formula kehadiran: Undangan × 2 (kehadiran penuh berpasangan)
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Jumlah Undangan & Live Estimation */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                  2. Jumlah Undangan Fisik / Digital
                </label>
                <span className="text-xs text-slate-muted font-medium">Minimal 100 Undangan</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-6 relative">
                  <input
                    type="number"
                    min="100"
                    step="10"
                    value={invitations}
                    onChange={(e) => setInvitations(Number(e.target.value))}
                    className="w-full text-lg font-bold px-4 py-3 rounded border border-slate-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                    placeholder="Contoh: 200"
                    required
                  />
                  <span className="absolute right-4 top-3.5 text-xs text-slate-muted font-semibold">
                    Undangan
                  </span>
                </div>

                {/* Estimated Attendees Result Box */}
                <div className="sm:col-span-6 bg-surface-container p-3.5 rounded border border-gold-dark/30 flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-primary text-white flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-gold-light" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-muted">
                      Estimasi Porsi Tamu ({eventType === 'wedding' ? 'Formula Wedding' : 'Non-Wedding'})
                    </p>
                    <p className="text-xl font-extrabold text-primary">
                      {estimatedAttendees} Porsi Tamu
                    </p>
                  </div>
                </div>
              </div>

              {invitations < 100 && (
                <p className="text-xs text-rose-600 font-medium">
                  * Jumlah undangan belum memenuhi batas minimal pemesanan (100 undangan).
                </p>
              )}
            </div>

            {/* 3. Anggaran / Budget */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                  3. Total Alokasi Anggaran Catering (Budget)
                </label>
                <span className="text-xs text-slate-muted">
                  Sistem akan memilah konfigurasi sesuai & alternatif di atas budget
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-3.5 text-base font-bold text-primary">
                  Rp
                </span>
                <input
                  type="number"
                  min="1000000"
                  step="500000"
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full text-lg font-bold pl-12 pr-4 py-3 rounded border border-slate-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                  placeholder="Contoh: 15000000"
                  required
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="text-xs text-slate-muted self-center">Pilihan cepat:</span>
                {[10000000, 15000000, 20000000, 30000000, 40000000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setBudget(val)}
                    className="text-xs px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-primary font-medium transition-colors"
                  >
                    Rp{(val / 1000000).toFixed(0)} Juta
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Preferensi Komponen Layanan */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-primary uppercase tracking-wider">
                4. Preferensi Jenis Layanan
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label
                  className={`p-3.5 rounded border cursor-pointer flex items-center justify-between transition-colors ${
                    preferences.includes('buffet')
                      ? 'border-primary bg-surface-container text-primary font-semibold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={preferences.includes('buffet')}
                      onChange={() => togglePreference('buffet')}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-sm">Prasmanan Utama</span>
                  </div>
                  <Utensils className="w-5 h-5 text-gold-dark shrink-0" />
                </label>

                <label
                  className={`p-3.5 rounded border cursor-pointer flex items-center justify-between transition-colors ${
                    preferences.includes('joglo')
                      ? 'border-primary bg-surface-container text-primary font-semibold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={preferences.includes('joglo')}
                      onChange={() => togglePreference('joglo')}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-sm">Pondok Joglo</span>
                  </div>
                  <Soup className="w-5 h-5 text-gold-dark shrink-0" />
                </label>

                <label
                  className={`p-3.5 rounded border cursor-pointer flex items-center justify-between transition-colors ${
                    preferences.includes('bundle')
                      ? 'border-primary bg-surface-container text-primary font-semibold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={preferences.includes('bundle')}
                      onChange={() => togglePreference('bundle')}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className="text-sm">Paket Bundling All-In</span>
                  </div>
                  <Package className="w-5 h-5 text-gold-dark shrink-0" />
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4 border-t border-slate-border">
              <button
                type="submit"
                disabled={invitations < 100 || isSubmitting}
                className={`w-full py-4 rounded-lg font-semibold text-base flex items-center justify-center gap-2 shadow-md transition-all ${
                  invitations >= 100 && !isSubmitting
                    ? 'bg-primary hover:bg-navy-dark text-white cursor-pointer'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-5 h-5 text-gold-accent" />
                <span>{isSubmitting ? 'Menghitung Rekomendasi...' : 'Kalkulasi & Tampilkan Rekomendasi Pintar'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
