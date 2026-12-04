import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Search, Calendar, ArrowRight, Sparkles, MapPin, FileSearch, AlertCircle, X, LogIn, LogOut, UserCheck } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import StatusBadge from '../components/common/StatusBadge';

export default function MyBookingsPage() {
  const { bookings, customerUser, backendConnected, loginCustomer, logoutCustomer } = useCatering();
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingResult, setTrackingResult] = useState(null); // { searched: string, booking: object | null }
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const handleCustomerLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await loginCustomer(loginEmail, loginPassword);
      if (!res.success) {
        setLoginError(res.message);
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleTrackBooking = (e) => {
    e.preventDefault();
    const normalized = trackingCode.trim().replace(/^#/, '').toLowerCase();
    if (!normalized) {
      setTrackingResult(null);
      return;
    }

    const match = bookings.find(
      (b) => (b.id || '').trim().toLowerCase() === normalized
    );
    setTrackingResult({
      searched: trackingCode.trim().replace(/^#/, ''),
      booking: match || null,
    });
  };

  const handleResetTracking = () => {
    setTrackingCode('');
    setTrackingResult(null);
  };

  const filteredBookings = useMemo(() => {
    return [...bookings]
      .sort((a, b) => new Date(b.created_at || b.event_date) - new Date(a.created_at || a.event_date))
      .filter((b) => {
        if (statusFilter !== 'all' && b.booking_status !== statusFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (b.customer_name || '').toLowerCase().includes(q) ||
          (b.id || '').toLowerCase().includes(q) ||
          (b.selected_service_name || '').toLowerCase().includes(q) ||
          (b.event_date || '').includes(q)
        );
      });
  }, [bookings, statusFilter, searchQuery]);

  const statusTabs = [
    { key: 'all', label: `Semua (${bookings.length})` },
    { key: 'pending', label: `Menunggu (${bookings.filter((b) => b.booking_status === 'pending').length})` },
    { key: 'confirmed', label: `Terkonfirmasi (${bookings.filter((b) => b.booking_status === 'confirmed').length})` },
    { key: 'cancelled', label: `Dibatalkan (${bookings.filter((b) => b.booking_status === 'cancelled').length})` },
  ];

  return (
    <div className="py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
              Pesanan Saya
            </h1>
            <p className="text-sm text-slate-muted max-w-xl">
              Pantau status pengajuan booking, jadwal acara, dan rincian pembayaran DP Anda di sini.
            </p>
          </div>

          <Link
            to="/recommendation"
            className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-5 py-3 rounded-lg shadow-sm transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-gold-accent" />
            <span>Buat Pesanan Baru</span>
          </Link>
        </div>

        {/* Hybrid Auth Status / Login Box (when connected to backend) */}
        {backendConnected && (
          customerUser ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2.5 text-emerald-900">
                <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>
                  Menampilkan pesanan untuk akun <strong>{customerUser.name}</strong> ({customerUser.email})
                </span>
              </div>
              <button
                type="button"
                onClick={logoutCustomer}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Akun</span>
              </button>
            </div>
          ) : (
            <div className="bg-white border border-slate-border rounded-xl p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <LogIn className="w-5 h-5 text-gold-dark shrink-0" />
                <h2 className="font-serif text-lg font-bold">Masuk untuk Melihat Pesanan dari Server</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-muted">
                Jika Anda sudah pernah memesan dan membuat akun saat checkout, masuk di sini untuk menyinkronkan riwayat pesanan Anda.
              </p>
              {loginError && (
                <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {loginError}
                </div>
              )}
              <form onSubmit={handleCustomerLogin} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Email akun Anda"
                  className="px-3.5 py-2 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="px-3.5 py-2 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loginLoading ? 'Memuat...' : 'Masuk & Muat Pesanan'}
                </button>
              </form>
            </div>
          )
        )}

        {/* Tracking / Cek Kode Booking / Invoice */}
        <div className="bg-white border border-slate-border rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/5 border border-slate-border flex items-center justify-center shrink-0 mt-0.5">
                <FileSearch className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-serif text-lg sm:text-xl font-bold text-primary">
                  Cek Kode Booking / Invoice
                </h2>
                <p className="text-xs sm:text-sm text-slate-muted">
                  Masukkan kode booking Anda (contoh: <span className="font-mono font-semibold text-primary">RC-202611-001</span>) untuk melacak status pesanan secara langsung.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleTrackBooking} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Masukkan kode booking atau kode invoice..."
                className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-border text-sm focus:border-primary outline-none font-mono"
              />
              {trackingCode && (
                <button
                  type="button"
                  onClick={handleResetTracking}
                  aria-label="Hapus pencarian kode booking"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 bg-gold-accent hover:bg-gold-dark text-primary font-semibold text-sm px-6 py-2.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Lacak Pesanan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {trackingResult && (
            trackingResult.booking ? (
              <div className="border border-emerald-200 bg-emerald-50/40 rounded-lg p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary bg-white border border-slate-border px-2.5 py-0.5 rounded">
                      #{trackingResult.booking.id}
                    </span>
                    <StatusBadge type={trackingResult.booking.booking_status} />
                    <span className="text-xs text-slate-muted inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-gold-dark" />
                      {trackingResult.booking.event_date}
                    </span>
                  </div>
                  <p className="font-serif text-lg font-bold text-primary">
                    {trackingResult.booking.selected_service_name || 'Konfigurasi Catering'}
                  </p>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Pemesan: <strong className="text-primary">{trackingResult.booking.customer_name}</strong> • Total Rp{Number(trackingResult.booking.total_cost || 0).toLocaleString('id-ID')}
                  </p>
                </div>

                <Link
                  to={`/booking/${trackingResult.booking.id}`}
                  className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-navy-dark text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Buka Detail Invoice</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="border border-rose-200 bg-rose-50/60 rounded-lg p-4 flex items-start gap-3 text-sm text-rose-800">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Kode booking tidak ditemukan</p>
                  <p className="text-xs text-rose-700 mt-0.5">
                    Pesanan dengan kode <span className="font-mono font-semibold">{trackingResult.searched}</span> tidak ditemukan. Pastikan penulisan kode sesuai dengan bukti pemesanan Anda.
                  </p>
                </div>
              </div>
            )
          )}
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white border border-slate-border rounded-xl p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {statusTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-primary text-white'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, ID, atau tanggal..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-border text-sm focus:border-primary outline-none"
            />
          </div>
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="bg-white border border-slate-border rounded-xl p-12 text-center space-y-4">
            <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h2 className="font-serif text-xl font-bold text-primary">
                Belum Ada Pesanan Ditemukan
              </h2>
              <p className="text-sm text-slate-muted max-w-md mx-auto">
                Anda belum memiliki pengajuan booking yang sesuai filter, atau silakan mulai simulasi rekomendasi untuk memesan.
              </p>
            </div>
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-2 bg-primary text-white text-sm font-semibold px-6 py-2.5 rounded-lg"
            >
              <span>Mulai Simulasi Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredBookings.map((booking) => {
              const dp = Number(booking.dp_amount || 0);
              const total = Number(booking.total_cost || 0);
              const remaining = Math.max(0, total - dp);

              return (
                <div
                  key={booking.id}
                  className="bg-white border border-slate-border rounded-xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <div className="space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-slate-muted bg-surface-container px-2.5 py-1 rounded">
                        #{booking.id}
                      </span>
                      <StatusBadge type={booking.booking_status} />
                      <span className="text-xs text-slate-muted inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gold-dark" />
                        {booking.event_date}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-serif text-xl font-bold text-primary">
                        {booking.selected_service_name || 'Konfigurasi Catering'}
                      </h3>
                      <p className="text-sm text-on-surface-variant mt-0.5">
                        Pemesan: <strong className="text-primary">{booking.customer_name}</strong> •{' '}
                        {booking.invitation_quantity} Undangan ({booking.estimated_attendees} Porsi)
                      </p>
                    </div>

                    {booking.venue_address && (
                      <p className="text-xs text-slate-muted inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                        <span>{booking.venue_address}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-border shrink-0">
                    <div className="lg:text-right space-y-0.5">
                      <span className="text-xs text-slate-muted block">Total Tagihan</span>
                      <span className="font-serif text-xl font-bold text-primary">
                        Rp{total.toLocaleString('id-ID')}
                      </span>
                      <p className="text-xs text-slate-muted">
                        DP: <strong className="text-emerald-700">Rp{dp.toLocaleString('id-ID')}</strong> • Sisa: Rp{remaining.toLocaleString('id-ID')}
                      </p>
                    </div>

                    <Link
                      to={`/booking/${booking.id}`}
                      className="inline-flex items-center gap-2 bg-surface-container hover:bg-primary hover:text-white text-primary text-sm font-semibold px-4 py-2.5 rounded-lg border border-slate-border transition-colors whitespace-nowrap"
                    >
                      <span>Lihat Detail</span>
                      <ArrowRight className="w-4 h-4" />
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
