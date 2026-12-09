import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ShieldCheck, AlertCircle, ArrowRight, Upload, CreditCard, Calendar, Info, UserCheck, LogIn, UserPlus, LogOut, Eye, EyeOff } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import { getApiErrorMessage } from '../services/api';
import BookingStepper from '../components/common/BookingStepper';

export default function BookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dateFromQuery = searchParams.get('date');

  const {
    selectedConfig,
    checkDateAvailability,
    submitBooking,
    customerUser,
    backendConnected,
    loginCustomer,
    registerCustomer,
    logoutCustomer,
  } = useCatering();

  // Form states
  const [name, setName] = useState(customerUser?.name || '');
  const [phone, setPhone] = useState(customerUser?.phone || '');
  const [email, setEmail] = useState(customerUser?.email || '');
  const [eventDate, setEventDate] = useState(dateFromQuery || '');
  const [venueAddress, setVenueAddress] = useState('');
  const [dpAmount, setDpAmount] = useState(1000000); // Minimum Rp1.000.000
  const [paymentProofName, setPaymentProofName] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hybrid Auth states
  const [authMode, setAuthMode] = useState('register'); // 'register' | 'login'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [showAuthPassword, setShowAuthPassword] = useState(false);

  // Fallback default config if user navigated directly without recommendation
  const config = selectedConfig || {
    title: 'Prasmanan Mawar (Pilihan Resepsi Standar)',
    subtitle: 'Konfigurasi Standar',
    configuration_type: 'custom',
    items: [{ menu_id: 2, slot_index: 1 }],
    total_cost: 10240000,
    portions: 320,
    components: [
      { name: 'Prasmanan Mawar', type: 'Prasmanan', portions: 320, price_per_portion: 32000 },
    ],
    event_summary: {
      event_type: 'wedding',
      invitation_quantity: 200,
      estimated_attendees: 320
    }
  };

  const totalCost = config.total_cost || 15000000;
  const remainingPayment = Math.max(0, totalCost - dpAmount);

  // Date availability validation
  const availability = checkDateAvailability(eventDate);

  useEffect(() => {
    if (dateFromQuery) {
      setEventDate(dateFromQuery);
    }
  }, [dateFromQuery]);

  useEffect(() => {
    if (customerUser) {
      if (!name) setName(customerUser.name || '');
      if (!phone) setPhone(customerUser.phone || '');
      if (!email) setEmail(customerUser.email || '');
    }
  }, [customerUser, name, phone, email]);

  const handleHybridAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res =
        authMode === 'login'
          ? await loginCustomer(authEmail, authPassword)
          : await registerCustomer({
              name: authName,
              email: authEmail,
              password: authPassword,
              phone: authPhone,
            });
      if (!res.success) {
        setAuthError(res.message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPaymentProofName(file.name);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (backendConnected && !customerUser) {
      setError('Silakan masuk atau daftar akun singkat di atas terlebih dahulu agar booking tersimpan ke server.');
      return;
    }

    // Validation per PRD 3.7 & 10
    if (!eventDate) {
      setError('Silakan pilih tanggal acara.');
      return;
    }
    if (!availability.isAvailable) {
      setError('Mohon maaf, kuota booking pada tanggal tersebut sudah penuh (3/3 kuota terisi). Silakan pilih tanggal lain pada kalender.');
      return;
    }
    if (dpAmount < 1000000) {
      setError('Down Payment (DP) minimal adalah Rp1.000.000.');
      return;
    }
    if (dpAmount > totalCost) {
      setError('Nominal DP tidak boleh melebihi total biaya keseluruhan.');
      return;
    }
    if (!phone || phone.length < 9) {
      setError('Silakan masukkan nomor telepon / WhatsApp yang valid.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const newBooking = await submitBooking({
        customer_name: name,
        customer_phone: phone,
        customer_email: email,
        event_type: config.event_summary?.event_type || 'wedding',
        event_date: eventDate,
        venue_address: venueAddress,
        invitation_quantity: config.event_summary?.invitation_quantity || 200,
        estimated_attendees: config.portions || 320,
        budget: config.event_summary?.budget || totalCost,
        configuration_type: config.configuration_type || (config.is_bundle ? 'bundle' : 'custom'),
        bundle_id: config.bundle_id || undefined,
        items: config.items || [{ menu_id: 2, slot_index: 1 }],
        selected_service_name: config.title,
        selected_menus: config.components?.map((c) => c.name) || [config.title],
        total_cost: totalCost,
        dp_amount: Number(dpAmount),
        proof_url: paymentProofName
          ? `https://storage.rezacatering.id/proofs/${encodeURIComponent(paymentProofName)}`
          : 'https://placehold.co/400x600/png?text=Bukti+Transfer+DP',
        notes,
      });

      navigate(`/booking/${newBooking.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Gagal mengirim pengajuan booking.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 sm:py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <BookingStepper currentStep={4} />

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
            Pengajuan Booking & Kunci Kuota Tanggal
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted max-w-lg mx-auto">
            Proses reservasi sebagai tamu (Guest Checkout). Status pemesanan akan berstatus <em>Menunggu Konfirmasi Admin</em> hingga bukti DP diverifikasi.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Perhatian</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Hybrid Auth Card (shown when connected to backend) */}
        {backendConnected && (
          customerUser ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2.5 text-emerald-900">
                <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>
                  Terhubung sebagai <strong>{customerUser.name}</strong> ({customerUser.email})
                </span>
              </div>
              <button
                type="button"
                onClick={logoutCustomer}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Ganti Akun</span>
              </button>
            </div>
          ) : (
            <div className="bg-white border-2 border-gold-dark/40 rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-border pb-3">
                <div>
                  <h2 className="font-serif text-lg font-bold text-primary">
                    Verifikasi Akun Pemesan (Wajib Sebelum Kirim Booking)
                  </h2>
                  <p className="text-xs text-slate-muted">
                    Masuk atau buat akun singkat agar riwayat pesanan dan status pembayaran DP Anda tersimpan aman di server.
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setAuthError(''); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      authMode === 'register' ? 'bg-primary text-white' : 'bg-surface-container text-primary'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Daftar Cepat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthError(''); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      authMode === 'login' ? 'bg-primary text-white' : 'bg-surface-container text-primary'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Masuk</span>
                  </button>
                </div>
              </div>

              {authError && (
                <div className="p-3 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {authError}
                </div>
              )}

              <form onSubmit={handleHybridAuth} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                {authMode === 'register' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-primary uppercase">Nama *</label>
                      <input
                        type="text"
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Nama lengkap"
                        className="w-full px-3 py-2 rounded border border-slate-border text-sm outline-none focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-primary uppercase">No. WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        placeholder="081234567890"
                        className="w-full px-3 py-2 rounded border border-slate-border text-sm outline-none focus:border-primary"
                      />
                    </div>
                  </>
                )}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-primary uppercase">Email *</label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="email@contoh.com"
                    className="w-full px-3 py-2 rounded border border-slate-border text-sm outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-primary uppercase">Password *</label>
                  <div className="relative">
                    <input
                      type={showAuthPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-3 pr-9 py-2 rounded border border-slate-border text-sm outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAuthPassword((prev) => !prev)}
                      aria-label={showAuthPassword ? 'Sembunyikan password' : 'Lihat password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-muted hover:text-primary transition-colors cursor-pointer"
                    >
                      {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="bg-gold-accent hover:bg-gold-dark text-primary font-semibold text-sm px-4 py-2 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {authLoading
                    ? 'Memproses...'
                    : authMode === 'login'
                      ? 'Masuk Akun'
                      : 'Daftar & Lanjut'}
                </button>
              </form>
            </div>
          )
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: GUEST INFORMATION & PAYMENT (Col 7) */}
          <div className="lg:col-span-7 bg-white border border-slate-border rounded-xl shadow-sm p-6 sm:p-8 space-y-6">
            <h3 className="font-serif text-xl font-bold text-primary border-b border-slate-border pb-3 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-gold-dark" />
              Data Pemesan (Customer / Guest)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-primary uppercase">
                  Nama Lengkap Pemesan / Pengantin *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso & Clarissa"
                  className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-primary uppercase">
                  Nomor WhatsApp Aktif *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-primary uppercase">
                  Email Notifikasi
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="budi@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-primary uppercase">
                  Tanggal Acara Resepsi *
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded border border-slate-border text-sm focus:border-primary outline-none font-semibold text-primary"
                  />
                  <Link
                    to="/calendar"
                    className="shrink-0 px-3 py-2 bg-surface-container hover:bg-surface-container-high rounded text-xs font-medium text-primary flex items-center gap-1"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Cek Kalender</span>
                  </Link>
                </div>
                {eventDate && (
                  <p className={`text-xs mt-1 ${availability.isAvailable ? 'text-emerald-700' : 'text-rose-600 font-bold'}`}>
                    Status kuota tanggal: {availability.confirmedCount} / 3 Terisi ({availability.isAvailable ? 'Tersedia' : 'PENUH - TIDAK DAPAT DIPESAN'})
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-primary uppercase">
                  Alamat Gedung / Lokasi Resepsi *
                </label>
                <textarea
                  rows="2"
                  required
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  placeholder="Contoh: Gedung Barunawati Lt. 2, Jl. Perak Barat No. 173, Surabaya"
                  className="w-full px-3.5 py-2 rounded border border-slate-border text-sm focus:border-primary outline-none"
                />
              </div>
            </div>

            {/* PAYMENT & DP SECTION */}
            <div className="pt-4 border-t border-slate-border space-y-4">
              <h3 className="font-serif text-xl font-bold text-primary flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-gold-dark" />
                Skema Down Payment (DP) Resmi
              </h3>

              <div className="p-4 rounded-lg bg-surface-container text-xs text-slate-muted space-y-2 border border-gold-dark/30">
                <p className="font-semibold text-primary">Rekening Resmi Reza Catering (Kunci Tanggal):</p>
                <div className="p-3 bg-white rounded border border-slate-border font-mono text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>Bank BCA:</span>
                    <strong className="text-primary font-bold">018-999-2345</strong>
                  </div>
                  <div className="flex justify-between text-xs text-slate-muted font-sans">
                    <span>Atas Nama:</span>
                    <span>CV REZA BOGA PERKASA</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  * Minimum DP adalah Rp1.000.000. Sisa pelunasan dapat diselesaikan H-7 sebelum hari acara.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-primary uppercase">
                    Nominal DP yang Ditransfer *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-primary">Rp</span>
                    <input
                      type="number"
                      min="1000000"
                      max={totalCost}
                      step="500000"
                      required
                      value={dpAmount}
                      onChange={(e) => setDpAmount(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2 rounded border border-slate-border text-sm font-bold text-primary focus:border-primary outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-primary uppercase">
                    Upload Bukti Transfer (Simulasi)
                  </label>
                  <label className="border border-dashed border-slate-border hover:border-primary rounded p-2 flex items-center justify-center gap-2 cursor-pointer bg-surface-container-low text-xs text-slate-muted hover:text-primary">
                    <Upload className="w-4 h-4 text-gold-dark" />
                    <span className="truncate">{paymentProofName || 'Pilih File Bukti Bayar'}</span>
                    <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-primary uppercase">
                  Catatan Tambahan untuk Tim Operasional
                </label>
                <textarea
                  rows="2"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: Penataan meja prasmanan indoor AC, minta tes food terlebih dahulu..."
                  className="w-full px-3 py-2 rounded border border-slate-border text-xs focus:border-primary outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!availability.isAvailable || isSubmitting || (backendConnected && !customerUser)}
              className={`w-full py-4 px-6 rounded-lg font-semibold text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                availability.isAvailable && !isSubmitting && (!backendConnected || customerUser)
                  ? 'bg-primary hover:bg-navy-dark text-white'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              <ShieldCheck className="w-5 h-5 text-gold-accent" />
              <span>{isSubmitting ? 'Mengirim Pengajuan Booking...' : 'Kirim Pengajuan Booking Resmi'}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* RIGHT COLUMN: BOOKING SUMMARY (Col 5) */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
            <div className="bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-4">
              <h3 className="font-serif text-xl font-bold text-primary border-b border-slate-border pb-3">
                Ringkasan Pemesanan
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-muted block">Paket / Konfigurasi:</span>
                  <span className="font-serif text-base font-bold text-primary">
                    {config.title}
                  </span>
                </div>

                <div className="p-3 bg-surface-container rounded space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Jenis Resepsi:</span>
                    <span className="font-bold text-primary uppercase">
                      {config.event_summary?.event_type === 'wedding' ? 'Pernikahan' : 'Non-Pernikahan'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Jumlah Undangan:</span>
                    <span className="font-bold text-primary">{config.event_summary?.invitation_quantity || 200} Undangan</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Porsi Terhitung:</span>
                    <span className="font-bold text-emerald-800">{config.portions} Porsi Tamu</span>
                  </div>
                </div>

                {/* Subtotal & DP Breakdown */}
                <div className="pt-2 border-t border-slate-border space-y-2 font-sans tabular-nums">
                  <div className="flex justify-between text-slate-muted text-xs">
                    <span>Total Tagihan:</span>
                    <span className="font-bold text-primary text-sm">
                      Rp{totalCost.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-800 text-xs">
                    <span>Rencana DP:</span>
                    <span className="font-bold">
                      - Rp{dpAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between text-primary text-sm pt-2 border-t border-dashed border-slate-200">
                    <span className="font-bold font-sans">Sisa Pelunasan (H-7):</span>
                    <span className="font-extrabold text-base">
                      Rp{remainingPayment.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded bg-amber-50 border border-gold-dark/20 text-xs text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                <span>
                  Admin akan memverifikasi bukti bayar dan menghubungi Anda via WhatsApp untuk konfirmasi kunci kuota tanggal.
                </span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
