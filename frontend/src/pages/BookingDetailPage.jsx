import React, { useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { Clock, ShieldCheck, XCircle, ArrowLeft, Printer, Phone, Copy, Check, CheckCircle2 } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import StatusBadge from '../components/common/StatusBadge';

export default function BookingDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { bookings } = useCatering();
  const [copied, setCopied] = useState(false);

  const booking =
    bookings.find((b) => String(b.id) === String(id)) ||
    (location.state?.trackedBooking && String(location.state.trackedBooking.id) === String(id)
      ? location.state.trackedBooking
      : null);

  const handleCopyId = async () => {
    if (!booking?.id) return;
    const text = String(booking.id);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure silently
    }
  };

  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-primary">Data Booking Tidak Ditemukan</h2>
        <p className="text-sm text-slate-muted">Kode reservasi {id} tidak terdaftar pada sistem kami.</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-primary text-white text-sm px-6 py-2.5 rounded font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    );
  }

  const isConfirmed = booking.booking_status === 'confirmed';
  const isCancelled = booking.booking_status === 'cancelled';
  const isPending = !isConfirmed && !isCancelled;

  const remaining = Math.max(0, (booking.total_cost || 0) - (booking.dp_amount || 0));

  return (
    <div className="py-12 bg-surface-container-low min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Back Link */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-slate-muted hover:text-primary transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-border text-xs text-primary hover:bg-surface-container transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Bukti Reservasi</span>
          </button>
        </div>

        {/* STATUS BANNER */}
        {isPending && (
          <div className="p-6 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-100 rounded-full text-amber-800">
                <Clock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-lg font-bold">Menunggu Konfirmasi Admin</h2>
                  <StatusBadge type="pending" label="Pending Verification" size="sm" />
                </div>
                <p className="text-xs text-amber-800/90 leading-relaxed">
                  Pengajuan booking Anda dengan kode <strong>{booking.id}</strong> telah diterima. Tim Admin Reza Catering sedang memverifikasi bukti transfer DP Anda. Tanggal akan resmi terkunci setelah status berubah menjadi Dikonfirmasi.
                </p>
              </div>
            </div>

            <a
              href={`https://wa.me/6281234567890?text=Halo%20Admin%20Reza%20Catering,%20saya%20sudah%20mengajukan%20booking%20dengan%20ID%20${booking.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-2 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold px-4 py-2.5 rounded transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>Konfirmasi via WhatsApp</span>
            </a>
          </div>
        )}

        {isConfirmed && (
          <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-emerald-100 rounded-full text-emerald-800">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-lg font-bold">Resmi Terkonfirmasi (Kunci Tanggal Sukses)</h2>
                  <StatusBadge type="confirmed" label="Confirmed" size="sm" />
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Selamat! Pembayaran DP Anda telah diverifikasi oleh tim Reza Catering. Slot tanggal acara <strong>{booking.event_date}</strong> telah resmi dikunci untuk Anda.
                </p>
              </div>
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="p-6 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 shadow-sm flex items-start gap-4">
            <div className="p-3 bg-rose-100 rounded-full text-rose-800">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold">Booking Dibatalkan</h2>
              <p className="text-xs text-rose-800 mt-1">
                Pengajuan reservasi ini telah dibatalkan atau slot kuota tanggal tidak mencukupi. Hubungi customer service untuk informasi pengembalian dana atau penjadwalan ulang.
              </p>
            </div>
          </div>
        )}

        {/* BOOKING DETAILS CARD */}
        <div className="bg-white border border-slate-border rounded-xl shadow-sm p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-border pb-6 gap-4">
            <div>
              <span className="text-xs font-bold text-slate-muted uppercase tracking-wider">
                ID Reservasi Resmi:
              </span>
              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                <h3 className="font-mono text-2xl font-extrabold text-primary">
                  {booking.id}
                </h3>
                <button
                  type="button"
                  onClick={handleCopyId}
                  title="Salin ID Reservasi"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                    copied
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-surface-container hover:bg-surface-container-high border-slate-border text-primary'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-muted" />
                      <span>Salin ID</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-muted block">Tanggal Pengajuan:</span>
              <span className="text-xs font-semibold text-primary">
                {new Date(booking.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
          </div>

          {/* Event & Guest Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-4">
              <h4 className="font-serif font-bold text-primary text-base border-b border-slate-100 pb-2">
                Informasi Pemesan
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-muted">Nama:</span>
                  <span className="font-bold text-primary">{booking.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">No. WhatsApp:</span>
                  <span className="font-bold text-primary">{booking.customer_phone}</span>
                </div>
                {booking.customer_email && (
                  <div className="flex justify-between">
                    <span className="text-slate-muted">Email:</span>
                    <span>{booking.customer_email}</span>
                  </div>
                )}
                <div className="flex justify-between items-start pt-1">
                  <span className="text-slate-muted">Lokasi Venue:</span>
                  <span className="font-semibold text-right max-w-xs">{booking.venue_address}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-serif font-bold text-primary text-base border-b border-slate-100 pb-2">
                Spesifikasi Acara
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-muted">Tanggal Acara:</span>
                  <span className="font-bold text-primary">{booking.event_date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">Jenis Acara:</span>
                  <span className="font-bold uppercase text-primary">
                    {booking.event_type === 'wedding' ? 'Pernikahan' : 'Non-Pernikahan'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">Jumlah Undangan:</span>
                  <span className="font-bold text-primary">{booking.invitation_quantity} Undangan</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-muted">Estimasi Porsi Tamu:</span>
                  <span className="font-bold text-emerald-800">{booking.estimated_attendees} Porsi</span>
                </div>
              </div>
            </div>
          </div>

          {/* Configuration & Menus */}
          <div className="space-y-3 pt-4 border-t border-slate-border">
            <h4 className="font-serif font-bold text-primary text-base">
              Layanan & Komposisi Menu
            </h4>
            <div className="p-4 rounded-lg bg-surface-container space-y-3">
              <p className="font-semibold text-primary text-sm">
                {booking.selected_service_name}
              </p>
              <div className="flex flex-wrap gap-2">
                {booking.selected_menus?.map((m, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 bg-white border border-slate-border px-3 py-1 rounded text-xs text-primary"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-gold-dark" />
                    <span>{m}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="p-6 rounded-lg bg-surface-container-low border border-slate-border space-y-3 font-sans tabular-nums">
            <div className="flex justify-between text-sm">
              <span className="text-slate-muted font-sans">Total Tagihan Pemesanan:</span>
              <span className="font-bold text-primary">
                Rp{(booking.total_cost || 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between text-sm text-emerald-800">
              <span className="font-sans">Down Payment (DP) Diajukan:</span>
              <span className="font-bold">
                Rp{(booking.dp_amount || 0).toLocaleString('id-ID')} ({booking.payment_status === 'verified' ? 'Terverifikasi' : 'Menunggu Verifikasi'})
              </span>
            </div>
            <div className="flex justify-between text-base pt-3 border-t border-dashed border-slate-300 text-primary">
              <span className="font-bold font-sans">Sisa Pembayaran (H-7):</span>
              <span className="font-extrabold text-lg">
                Rp{remaining.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
