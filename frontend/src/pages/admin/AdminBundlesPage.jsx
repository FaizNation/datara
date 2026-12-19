import React, { useState } from 'react';
import { Layers, CheckCircle2, Info, Edit2, Save, Plus, Trash2, X } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { getApiErrorMessage } from '../../services/api';
import NumericInput from '../../components/common/NumericInput';
import {
  BROCHURE_INCLUDES,
  getResolvedPackageStructure,
} from '../../services/catalog2027Helper';

export default function AdminBundlesPage() {
  const { packages2027, adminPackages, adminAddPackage, adminEditPackage, adminRemovePackage, showFeedback, confirmAction } = useCatering();

  const sourceList = adminPackages.length > 0 ? adminPackages : packages2027;
  const weddingPackages = sourceList.filter((p) => p.group_name === 'Paket Bundling');

  const [isAdding, setIsAdding] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState(18000000);
  const [newCapacity, setNewCapacity] = useState(350);
  const [newDescription, setNewDescription] = useState('');

  const [editingCode, setEditingCode] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState(0);
  const [saving, setSaving] = useState(false);

  const handleCreateBundle = async (e) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim() || Number(newPrice) < 1000000) {
      showFeedback({
        type: 'error',
        title: 'Data Paket Tidak Valid',
        message: 'Kode paket, nama paket, dan harga minimal Rp1.000.000 wajib diisi.',
      });
      return;
    }
    setSaving(true);
    try {
      await adminAddPackage({
        code: newCode.trim().toUpperCase(),
        group_name: 'Paket Bundling',
        name: newName.trim(),
        price: Number(newPrice),
        unit: 'per paket',
        min_order: 1,
        capacity: Math.max(100, Number(newCapacity) || 350),
        capacity_unit: 'orang',
        description: newDescription.trim() || undefined,
        is_active: true,
      });
      setIsAdding(false);
      setNewCode('');
      setNewName('');
      setNewPrice(18000000);
      setNewCapacity(350);
      setNewDescription('');
      showFeedback({
        type: 'success',
        title: 'Wedding Package Ditambahkan',
        message: `Paket ${newName.trim()} berhasil disimpan ke database.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menambah Wedding Package',
        message: getApiErrorMessage(err, 'Pastikan kode paket belum digunakan.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBundle = async (pkg) => {
    if (!pkg.id) {
      showFeedback({
        type: 'error',
        title: 'Backend Belum Terhubung',
        message: 'ID paket database tidak ditemukan.',
      });
      return;
    }
    const ok = await confirmAction({
      title: 'Hapus Wedding Package',
      message: `Paket "${pkg.name}" (${pkg.code}) akan dihapus permanen dari database. Lanjutkan?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      await adminRemovePackage(pkg.id);
      showFeedback({
        type: 'success',
        title: 'Wedding Package Dihapus',
        message: `${pkg.name} berhasil dihapus dari database.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menghapus Paket',
        message: getApiErrorMessage(err, 'Paket mungkin masih digunakan pada booking aktif.'),
      });
    }
  };

  const startEdit = (pkg) => {
    setEditingCode(pkg.code);
    setEditName(pkg.name);
    setEditPrice(Number(pkg.price));
  };

  const handleSaveEdit = async (pkg) => {
    if (!editName.trim() || Number(editPrice) < 1000000) {
      showFeedback({
        type: 'error',
        title: 'Data Paket Tidak Valid',
        message: 'Nama Wedding Package dan harga minimal Rp1.000.000 wajib diisi.',
      });
      return;
    }
    if (!pkg.id) {
      showFeedback({
        type: 'error',
        title: 'Backend Belum Terhubung',
        message: 'ID paket database tidak ditemukan. Pastikan backend berjalan.',
      });
      return;
    }
    setSaving(true);
    try {
      await adminEditPackage(pkg.id, {
        name: editName.trim(),
        price: Number(editPrice),
      });
      setEditingCode(null);
      showFeedback({
        type: 'success',
        title: 'Wedding Package Diperbarui',
        message: `${editName.trim()} berhasil diperbarui di database.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Memperbarui Paket',
        message: getApiErrorMessage(err, 'Gagal menyimpan perubahan Wedding Package.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Wedding Package All-In (Katalog 2027)
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
            Kelola daftar, nama, dan harga resmi paket pernikahan All-In (Intimate, Silver, Gold — varian Paket A &amp; B) sesuai brosur Reza Catering 2027.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-gold-accent" />
          <span>Tambah Wedding Package</span>
        </button>
      </div>

      {isAdding && (
        <div className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-border pb-2">
            <h2 className="font-serif text-lg font-bold text-primary">
              Tambah Wedding Package Baru
            </h2>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="text-slate-muted hover:text-primary cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form noValidate onSubmit={handleCreateBundle} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-primary">Kode Paket *</label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="Contoh: P20"
                maxLength={10}
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary uppercase"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Nama Paket *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: Wedding Package Platinum - Paket A"
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Harga Paket (Rp) *</label>
              <NumericInput
                thousands
                value={newPrice}
                onChange={setNewPrice}
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary font-bold"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Estimasi Kapasitas (Orang)</label>
              <NumericInput
                value={newCapacity}
                onChange={setNewCapacity}
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary font-bold"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-primary">Deskripsi (Opsional)</label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Keterangan singkat paket pernikahan..."
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-border">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 rounded-lg border border-slate-border text-xs font-semibold text-slate-muted cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-navy-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5 text-gold-accent" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Paket'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="p-4 rounded-xl bg-amber-50 border border-gold-dark/35 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Ketentuan Resmi Wedding Package:</p>
          <p className="opacity-90 mt-0.5">
            Tidak berlaku kombinasi/susun menu pada paket bundling, dan program bonus Rp30 Juta / Rp50 Juta tidak berlaku untuk Wedding Package.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {weddingPackages.map((pkg) => {
          const resolved = getResolvedPackageStructure(pkg.code);
          const summaryLines = resolved?.summaryLines || [];
          const capacityPax =
            pkg.code <= 'P15' ? 350 : pkg.code <= 'P17' ? 500 : 1000;
          const isEditing = editingCode === pkg.code;

          return (
            <div
              key={pkg.code}
              className="bg-white rounded-xl border border-slate-border shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container text-primary">
                      {pkg.code} • Tetap All-In
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="mt-1.5 w-full px-3 py-1.5 rounded border border-primary text-base font-serif font-bold text-primary outline-none"
                      />
                    ) : (
                      <h2 className="font-serif text-lg font-bold text-primary mt-1.5">
                        {pkg.name}
                      </h2>
                    )}
                  </div>
                  {!isEditing ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(pkg)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-border hover:border-primary text-xs font-semibold text-primary hover:bg-surface-container cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-gold-dark" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBundle(pkg)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer"
                        title="Hapus Paket"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <Layers className="w-5 h-5 text-gold-dark shrink-0" />
                  )}
                </div>

                {isEditing ? (
                  <div className="p-3.5 rounded-lg bg-surface-container-low border border-primary/40 space-y-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-primary uppercase">Harga Paket (Rp)</label>
                      <NumericInput
                        thousands
                        value={editPrice}
                        onChange={setEditPrice}
                        className="w-full px-3 py-1.5 rounded border border-slate-border bg-white text-sm font-bold text-primary font-sans tabular-nums outline-none focus:border-primary"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingCode(null)}
                        className="px-3 py-1.5 rounded border border-slate-border bg-white text-xs font-semibold text-primary cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveEdit(pkg)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-primary hover:bg-navy-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5 text-gold-accent" />
                        <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-lg bg-surface-container-low border border-slate-border font-sans tabular-nums">
                    <span className="text-[11px] text-slate-muted block">Harga Resmi Paket</span>
                    <span className="text-2xl font-extrabold text-primary">
                      Rp{Number(pkg.price).toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-slate-muted block mt-0.5">
                      Estimasi kapasitas ~{capacityPax} porsi tamu
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    Rincian Isi Paket:
                  </p>
                  <ul className="space-y-1.5 text-xs text-on-surface-variant">
                    {summaryLines.map((line, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-gold-dark shrink-0 mt-0.5" />
                          <span>{line.label}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-5 py-3 bg-surface-container-low border-t border-slate-border text-[11px] text-slate-muted">
                Termasuk {BROCHURE_INCLUDES.length} fasilitas standar brosur (Test Food, Pramusaji, Dekorasi FnB, dll).
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
