import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Info, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import StatusBadge from '../components/common/StatusBadge';

export default function CalendarPage() {
  const navigate = useNavigate();
  const { bookings, selectedConfig, checkDateAvailability } = useCatering();

  // State for currently displayed Month & Year
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation handlers
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // Calendar grid calculations
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Format date helper: YYYY-MM-DD
  const formatDateString = (d) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const handleSelectDate = (dateStr, availability) => {
    if (!availability.isAvailable) return;
    setSelectedDate(dateStr);
  };

  const handleProceedToBooking = () => {
    if (!selectedDate) return;
    navigate(`/booking?date=${selectedDate}`);
  };

  const selectedAvailability = selectedDate ? checkDateAvailability(selectedDate) : null;

  return (
    <div className="py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-container text-gold-light px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border border-gold-dark/40">
            <CalendarIcon className="w-4 h-4 text-gold-accent" />
            <span>Sistem Kuota Terintegrasi 1 Tahun</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Kalender Kuota & Kunci Tanggal Acara
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">
            Setiap tanggal dibatasi maksimal <strong className="text-primary font-bold">3 booking terkonfirmasi</strong>. Status pending tidak mengurangi kuota operasional.
          </p>
        </div>

        {/* Selected Config Info Pill (if user arrived from recommendation) */}
        {selectedConfig && (
          <div className="p-4 rounded-xl bg-surface border border-gold-dark/30 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-3xl text-gold-dark">
                task_alt
              </span>
              <div>
                <p className="text-xs text-slate-muted uppercase font-semibold">Konfigurasi Terpilih:</p>
                <p className="font-serif text-lg font-bold text-primary">
                  {selectedConfig.title}
                </p>
                <p className="text-xs text-slate-muted">
                  Total Estimasi: <strong className="text-primary">Rp{selectedConfig.total_cost.toLocaleString('id-ID')}</strong> ({selectedConfig.portions} Porsi)
                </p>
              </div>
            </div>
            <Link
              to="/recommendation/results"
              className="text-xs font-semibold text-primary hover:text-gold-dark underline"
            >
              Ganti Konfigurasi
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* CALENDAR GRID (Col 8) */}
          <div className="lg:col-span-8 bg-white border border-slate-border rounded-xl shadow-sm p-6 sm:p-8 space-y-6">
            {/* Month Header Controls */}
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-primary">
                {monthNames[month]} {year}
              </h2>

              <div className="flex items-center gap-2">
                <button
                  onClick={prevMonth}
                  className="p-2 rounded border border-slate-border hover:bg-surface-container transition-colors text-primary"
                  aria-label="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={nextMonth}
                  className="p-2 rounded border border-slate-border hover:bg-surface-container transition-colors text-primary"
                  aria-label="Bulan Berikutnya"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Day Names Header */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs uppercase tracking-wider text-slate-muted pb-2 border-b border-slate-border">
              <span className="text-rose-600">Min</span>
              <span>Sen</span>
              <span>Sel</span>
              <span>Rab</span>
              <span>Kam</span>
              <span>Jum</span>
              <span className="text-primary">Sab</span>
            </div>

            {/* Calendar Cells */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {/* Empty offset days */}
              {Array.from({ length: firstDayIndex }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded bg-surface-container-low/40 opacity-40"></div>
              ))}

              {/* Month Days */}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = formatDateString(dayNum);
                const availability = checkDateAvailability(dateStr);
                const isSelected = selectedDate === dateStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => handleSelectDate(dateStr, availability)}
                    disabled={!availability.isAvailable}
                    className={`h-20 sm:h-24 p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all relative ${
                      !availability.isAvailable
                        ? 'bg-rose-50/70 border-rose-200 cursor-not-allowed opacity-75'
                        : isSelected
                        ? 'bg-primary text-white border-primary shadow-md ring-2 ring-gold-dark'
                        : 'bg-white hover:bg-surface-container border-slate-border text-on-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs sm:text-sm font-bold ${
                        isSelected ? 'text-white' : !availability.isAvailable ? 'text-rose-700 line-through' : 'text-primary'
                      }`}>
                        {dayNum}
                      </span>

                      {/* Small Indicator Pill */}
                      {!availability.isAvailable ? (
                        <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                      ) : availability.remainingSlots === 1 ? (
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      )}
                    </div>

                    {/* Slot Caption */}
                    <div className="text-[10px] leading-tight">
                      {!availability.isAvailable ? (
                        <span className="text-rose-700 font-bold block">Penuh (3/3)</span>
                      ) : isSelected ? (
                        <span className="text-gold-light font-semibold block">Terpilih</span>
                      ) : availability.confirmedCount === 0 ? (
                        <span className="text-emerald-700 font-medium block">Tersedia</span>
                      ) : (
                        <span className="text-amber-800 font-medium block">
                          Sisa {availability.remainingSlots} Kuota
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="pt-4 border-t border-slate-border flex flex-wrap items-center justify-between gap-4 text-xs text-slate-muted">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-emerald-500"></span>
                <span>Tersedia (0-1 Confirmed)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-amber-500"></span>
                <span>Sisa 1 Slot Terakhir</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-rose-500"></span>
                <span>Penuh (3/3 Confirmed)</span>
              </div>
            </div>
          </div>

          {/* SIDE PANEL: SELECTED DATE & BOOKING SUMMARY (Col 4) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-5">
              <h3 className="font-serif text-xl font-bold text-primary border-b border-slate-border pb-3">
                Detail Tanggal Terpilih
              </h3>

              {selectedDate ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-surface-container space-y-2">
                    <p className="text-xs text-slate-muted uppercase font-semibold">Tanggal Rencana Resepsi:</p>
                    <p className="font-serif text-2xl font-bold text-primary">
                      {new Date(selectedDate).toLocaleDateString('id-ID', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-muted">Status Kuota:</span>
                      <span className="font-bold text-emerald-800">
                        {selectedAvailability.confirmedCount} / 3 Terisi
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-muted">Sisa Kuota:</span>
                      <span className="font-bold text-primary">
                        {selectedAvailability.remainingSlots} Resepsi
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-muted">Kapasitas Hari Ini:</span>
                      <span className="font-semibold text-emerald-700">Dapat Dipesan</span>
                    </div>
                  </div>

                  <div className="p-3 bg-emerald-50 rounded border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Tanggal tersedia! Booking dapat diajukan dengan minimal DP Rp1.000.000.</span>
                  </div>

                  <button
                    onClick={handleProceedToBooking}
                    className="w-full py-3.5 px-4 rounded-lg bg-primary hover:bg-navy-dark text-white font-semibold text-sm flex items-center justify-center gap-2 shadow transition-all cursor-pointer"
                  >
                    <span>Lanjut Isi Form Reservasi</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="py-10 text-center space-y-3 text-slate-muted">
                  <span className="material-symbols-outlined text-4xl text-slate-300">
                    event_seat
                  </span>
                  <p className="text-sm">
                    Silakan klik salah satu tanggal hijau/kuning pada kalender untuk memeriksa ketersediaan dan melanjutkan reservasi.
                  </p>
                </div>
              )}
            </div>

            {/* Booking Discipline Card */}
            <div className="p-5 rounded-xl bg-surface border border-gold-dark/30 text-xs text-slate-muted space-y-2">
              <div className="flex items-center gap-2 text-primary font-bold">
                <ShieldCheck className="w-4 h-4 text-gold-accent" />
                <span>Ketentuan Penguncian Tanggal</span>
              </div>
              <p className="leading-relaxed">
                Pengajuan tanggal bersifat sementara (pending) sampai verifikasi bukti pembayaran DP (minimal Rp1.000.000) disetujui oleh admin.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
