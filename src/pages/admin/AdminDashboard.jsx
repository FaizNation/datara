import React from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  DollarSign,
  AlertTriangle,
  Calendar,
  ArrowRight,
  TrendingUp,
  Users
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminDashboard() {
  const { bookings, services, bundles } = useCatering();

  const confirmedBookings = bookings.filter((b) => b.booking_status === 'confirmed');
  const pendingBookings = bookings.filter((b) => b.booking_status === 'pending');
  const totalVerifiedRevenue = confirmedBookings.reduce((sum, b) => sum + (b.dp_amount || 0), 0);
  const totalExpectedRevenue = confirmedBookings.reduce((sum, b) => sum + (b.total_cost || 0), 0);

  return (
    <div className="space-y-8">
      {/* Top Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Dashboard Ikhtisar Operasional
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
            Ringkasan data reservasi, verifikasi uang muka (DP), dan status kapasitas kuota 3 acara/hari.
          </p>
        </div>

        <Link
          to="/admin/bookings"
          className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors"
        >
          <ClipboardList className="w-4 h-4" />
          <span>Kelola Semua Booking</span>
        </Link>
      </div>

      {/* METRIC STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Total Reservasi</span>
            <ClipboardList className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-primary">
            {bookings.length}
          </div>
          <p className="text-[11px] text-slate-muted">Seluruh pengajuan guest</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Menunggu Verifikasi</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-amber-700">
            {pendingBookings.length}
          </div>
          <p className="text-[11px] text-slate-muted">Perlu konfirmasi admin</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Kunci Tanggal Sukses</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-800">
            {confirmedBookings.length}
          </div>
          <p className="text-[11px] text-slate-muted">Kapasitas resmi terisi</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-slate-muted">
            <span className="text-xs font-bold uppercase tracking-wider">Total DP Terverifikasi</span>
            <DollarSign className="w-4 h-4 text-gold-dark" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-primary font-mono">
            Rp{totalVerifiedRevenue.toLocaleString('id-ID')}
          </div>
          <p className="text-[11px] text-slate-muted">
            Potensi omzet: Rp{totalExpectedRevenue.toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {/* RECENT BOOKINGS TABLE */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-border flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-primary">
              Pengajuan Reservasi Terbaru
            </h3>
            <p className="text-xs text-slate-muted">Daftar booking yang masuk melalui website tamu</p>
          </div>
          <Link
            to="/admin/bookings"
            className="text-xs text-primary font-semibold hover:text-gold-dark flex items-center gap-1"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
              <tr>
                <th className="py-3 px-4">ID Booking</th>
                <th className="py-3 px-4">Nama Pemesan</th>
                <th className="py-3 px-4">Tanggal Acara</th>
                <th className="py-3 px-4">Paket / Layanan</th>
                <th className="py-3 px-4">Total Biaya</th>
                <th className="py-3 px-4">DP Masuk</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.slice(0, 5).map((b) => (
                <tr key={b.id} className="hover:bg-surface-container-low transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-primary">{b.id}</td>
                  <td className="py-3 px-4 font-semibold text-primary">{b.customer_name}</td>
                  <td className="py-3 px-4">{b.event_date}</td>
                  <td className="py-3 px-4 truncate max-w-[180px]">{b.selected_service_name}</td>
                  <td className="py-3 px-4 font-mono font-semibold">
                    Rp{b.total_cost.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-4 font-mono text-emerald-800">
                    Rp{b.dp_amount.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge
                      type={b.booking_status}
                      label={b.booking_status === 'confirmed' ? 'Dikonfirmasi' : 'Pending'}
                      size="sm"
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      to={`/booking/${b.id}`}
                      target="_blank"
                      className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-[11px]"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
