import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Check,
  Calendar,
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminBookingsPage() {
  const { bookings, updateBookingStatus, verifyPayment, checkDateAvailability } = useCatering();

  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Filter & Search logic
  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = filterStatus === 'all' || b.booking_status === filterStatus;
    const matchesSearch =
      b.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.customer_phone.includes(searchQuery);
    return matchesStatus && matchesSearch;
  });

  const handleConfirm = (id, date) => {
    const avail = checkDateAvailability(date);
    if (!avail.isAvailable) {
      alert(`Peringatan: Kuota tanggal ${date} sudah mencapai batas maksimal 3 confirmed bookings. Tidak dapat menambah confirmed booking lagi untuk menghindari overbooking.`);
      return;
    }
    verifyPayment(id);
  };

  const handleCancel = (id) => {
    if (window.confirm('Apakah Anda yakin ingin membatalkan booking ini?')) {
      updateBookingStatus(id, 'cancelled');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Manajemen Pemesanan (Bookings)
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Verifikasi pembayaran DP dan tetapkan status konfirmasi kunci tanggal secara berkala.
          </p>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white p-4 rounded-xl border border-slate-border shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'confirmed', 'cancelled'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                filterStatus === st
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container text-slate-muted hover:text-primary'
              }`}
            >
              {st === 'all' ? 'Semua Status' : st} (
              {st === 'all'
                ? bookings.length
                : bookings.filter((b) => b.booking_status === st).length}
              )
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-muted absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID, Nama, No. HP..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded border border-slate-border focus:border-primary outline-none"
          />
        </div>
      </div>

      {/* BOOKINGS TABLE */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
              <tr>
                <th className="py-3.5 px-4">ID Booking</th>
                <th className="py-3.5 px-4">Nama Pemesan</th>
                <th className="py-3.5 px-4">Kontak WhatsApp</th>
                <th className="py-3.5 px-4">Tanggal Acara</th>
                <th className="py-3.5 px-4">Paket / Layanan</th>
                <th className="py-3.5 px-4">Total Biaya</th>
                <th className="py-3.5 px-4">DP Ditransfer</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Aksi Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-slate-muted">
                    Tidak ditemukan data booking yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const isPending = b.booking_status === 'pending';
                  const isConfirmed = b.booking_status === 'confirmed';

                  return (
                    <tr key={b.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-primary">{b.id}</td>
                      <td className="py-3.5 px-4 font-semibold text-primary">{b.customer_name}</td>
                      <td className="py-3.5 px-4">{b.customer_phone}</td>
                      <td className="py-3.5 px-4 font-semibold text-primary">{b.event_date}</td>
                      <td className="py-3.5 px-4 max-w-[160px] truncate">{b.selected_service_name}</td>
                      <td className="py-3.5 px-4 font-mono">
                        Rp{b.total_cost.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-emerald-800">
                        Rp{b.dp_amount.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          type={b.booking_status}
                          label={b.booking_status === 'confirmed' ? 'Dikonfirmasi' : b.booking_status}
                          size="sm"
                        />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isPending && (
                            <button
                              onClick={() => handleConfirm(b.id, b.event_date)}
                              title="Verifikasi DP & Kunci Kuota Tanggal"
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3 h-3" />
                              <span>Konfirmasi</span>
                            </button>
                          )}

                          {isPending && (
                            <button
                              onClick={() => handleCancel(b.id)}
                              title="Tolak / Batalkan Booking"
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[10px] font-bold border border-rose-200 transition-colors"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Tolak</span>
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedBooking(b)}
                            className="p-1.5 text-slate-500 hover:text-primary rounded hover:bg-surface-container"
                            title="Lihat Detail Lengkap"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DETAIL BOOKING */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-xs font-bold text-slate-muted uppercase">Detail Reservasi:</span>
                <h3 className="font-mono text-xl font-bold text-primary">{selectedBooking.id}</h3>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-surface-container rounded space-y-1">
                <p><strong>Nama:</strong> {selectedBooking.customer_name}</p>
                <p><strong>WhatsApp:</strong> {selectedBooking.customer_phone}</p>
                <p><strong>Email:</strong> {selectedBooking.customer_email || '-'}</p>
                <p><strong>Alamat Venue:</strong> {selectedBooking.venue_address}</p>
              </div>

              <div className="p-3 bg-surface-container rounded space-y-1">
                <p><strong>Tanggal Acara:</strong> {selectedBooking.event_date}</p>
                <p><strong>Jumlah Undangan:</strong> {selectedBooking.invitation_quantity} Undangan</p>
                <p><strong>Estimasi Porsi Tamu:</strong> {selectedBooking.estimated_attendees} Porsi</p>
                <p><strong>Konfigurasi:</strong> {selectedBooking.selected_service_name}</p>
              </div>

              <div className="p-3 bg-surface-container rounded space-y-1 font-mono">
                <p><strong>Total Tagihan:</strong> Rp{selectedBooking.total_cost.toLocaleString('id-ID')}</p>
                <p className="text-emerald-800"><strong>DP Ditransfer:</strong> Rp{selectedBooking.dp_amount.toLocaleString('id-ID')}</p>
                <p><strong>Status Pembayaran:</strong> {selectedBooking.payment_status}</p>
              </div>

              {selectedBooking.notes && (
                <div className="p-2 border border-slate-border rounded bg-slate-50">
                  <p className="font-semibold text-primary">Catatan Klien:</p>
                  <p>{selectedBooking.notes}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t flex justify-end gap-2">
              <button
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2 rounded border border-slate-border text-xs font-semibold hover:bg-slate-50"
              >
                Tutup
              </button>
              <Link
                to={`/booking/${selectedBooking.id}`}
                target="_blank"
                className="px-4 py-2 rounded bg-primary text-white text-xs font-semibold hover:bg-navy-dark"
              >
                Buka Bukti Reservasi
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
