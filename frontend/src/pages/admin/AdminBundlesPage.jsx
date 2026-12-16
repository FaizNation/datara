import React, { useState } from 'react';
import { Edit2, Save, CheckCircle2, Plus, Trash2, AlertCircle } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { getApiErrorMessage } from '../../services/api';

export default function AdminBundlesPage() {
  const {
    adminBundles,
    adminAddBundle,
    adminEditBundle,
    adminRemoveBundle,
    showFeedback,
    confirmAction,
  } = useCatering();

  const [editingId, setEditingId] = useState(null);
  const [tempName, setTempName] = useState('');
  const [tempDesc, setTempDesc] = useState('');
  const [tempPrice, setTempPrice] = useState(0);
  const [tempCapacity, setTempCapacity] = useState(0);

  // Add new bundle state
  const [isAdding, setIsAdding] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState(15000000);
  const [newCapacity, setNewCapacity] = useState(200);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const showMessage = (text, type = 'success') => {
    setNotice({ type, text });
    if (type === 'success') {
      setTimeout(() => setNotice(null), 3000);
      showFeedback({ type: 'success', title: 'Paket Bundling Diperbarui', message: text });
    } else {
      showFeedback({ type: 'error', title: 'Gagal Memproses Bundling', message: text });
    }
  };

  const startEdit = (bundle) => {
    setEditingId(bundle.id);
    setTempName(bundle.name);
    setTempDesc(bundle.description || '');
    setTempPrice(Number(bundle.price));
    setTempCapacity(Number(bundle.capacity_invitations));
  };

  const validateBundle = (name, price, capacity) => {
    if (String(name).trim().length < 2) return 'Nama paket wajib diisi minimal 2 karakter.';
    if (!Number(price) || Number(price) < 1000000) return 'Harga paket minimal Rp1.000.000.';
    if (!Number(capacity) || Number(capacity) < 100) return 'Kapasitas undangan minimal 100.';
    return '';
  };

  const handleSaveEdit = async (id) => {
    const problem = validateBundle(tempName, tempPrice, tempCapacity);
    if (problem) {
      showMessage(problem, 'error');
      return;
    }
    setSaving(true);
    try {
      await adminEditBundle(id, {
        name: tempName.trim(),
        description: tempDesc.trim(),
        price: Number(tempPrice),
        capacity_invitations: Number(tempCapacity),
      });
      setEditingId(null);
      showMessage('Paket bundling berhasil diperbarui di database!');
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal memperbarui paket bundling.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newCode.trim()) {
      showMessage('Kode unik paket wajib diisi.', 'error');
      return;
    }
    const problem = validateBundle(newName, newPrice, newCapacity);
    if (problem) {
      showMessage(problem, 'error');
      return;
    }
    setSaving(true);
    try {
      await adminAddBundle({
        code: newCode.trim(),
        name: newName.trim(),
        description: newDesc.trim(),
        price: Number(newPrice),
        capacity_invitations: Number(newCapacity),
        is_active: true,
      });
      setIsAdding(false);
      setNewCode('');
      setNewName('');
      setNewDesc('');
      setNewPrice(15000000);
      setNewCapacity(200);
      showMessage('Paket bundling baru berhasil ditambahkan!');
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menambahkan paket bundling.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (bundle) => {
    const ok = await confirmAction({
      title: 'Hapus Paket Bundling',
      message: `Paket "${bundle.name}" akan dihapus. Lanjutkan?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      await adminRemoveBundle(bundle.id);
      showMessage(`Paket "${bundle.name}" berhasil dihapus.`);
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menghapus paket bundling.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Manajemen Paket Bundling All-In
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Kelola paket tetap (`/api/admin/bundles`). Kustomisasi komponen bundling dikunci `false` sesuai aturan MVP backend.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-gold-accent" />
          <span>Tambah Paket Bundling</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
            notice.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {isAdding && (
        <form noValidate onSubmit={handleCreate} className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4 text-xs">
          <h3 className="font-serif text-lg font-bold text-primary border-b pb-2">
            Tambah Paket Bundling Baru
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="font-bold text-primary">Kode Unik *</label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="misal: bundling_4"
                className="w-full p-2 rounded border border-slate-border font-mono outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Nama Paket *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="misal: Bundling 4 VIP"
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Harga Paket (Rp) *</label>
              <input
                type="number"
                min="1000000"
                step="500000"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-full p-2 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Kapasitas Undangan *</label>
              <input
                type="number"
                min="100"
                step="50"
                required
                value={newCapacity}
                onChange={(e) => setNewCapacity(e.target.value)}
                className="w-full p-2 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4 space-y-1">
              <label className="font-bold text-primary">Deskripsi Paket</label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Keterangan fasilitas paket bundling..."
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 rounded border border-slate-border hover:bg-slate-50 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded bg-primary hover:bg-navy-dark text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              Simpan Bundling
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {adminBundles.map((bundle) => {
          const isEditing = editingId === bundle.id;
          const priceNum = Number(bundle.price || 0);

          return (
            <div
              key={bundle.id}
              className="bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gold-dark bg-gold-soft px-2.5 py-0.5 rounded">
                    {bundle.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(bundle)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hapus Paket"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isEditing ? (
                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="font-bold text-primary block">Nama Paket</label>
                      <input
                        type="text"
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        className="w-full p-1.5 mt-0.5 border rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-primary block">Deskripsi</label>
                      <textarea
                        rows={2}
                        value={tempDesc}
                        onChange={(e) => setTempDesc(e.target.value)}
                        className="w-full p-1.5 mt-0.5 border rounded text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="font-serif text-xl font-bold text-primary">
                      {bundle.name}
                    </h3>
                    <p className="text-xs text-slate-muted leading-relaxed">
                      {bundle.description}
                    </p>
                  </>
                )}

                {/* Price & Capacity Editor */}
                <div className="p-4 rounded-lg bg-surface-container space-y-2 text-xs">
                  <div>
                    <span className="text-slate-muted block">Harga Paket:</span>
                    {isEditing ? (
                      <input
                        type="number"
                        step="500000"
                        value={tempPrice}
                        onChange={(e) => setTempPrice(e.target.value)}
                        className="w-full p-1.5 mt-1 border rounded font-sans tabular-nums font-bold text-primary text-sm"
                      />
                    ) : (
                      <span className="font-sans tabular-nums text-xl font-extrabold text-primary">
                        Rp{priceNum.toLocaleString('id-ID')}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-muted block">Kapasitas Maksimal Undangan:</span>
                    {isEditing ? (
                      <input
                        type="number"
                        step="50"
                        value={tempCapacity}
                        onChange={(e) => setTempCapacity(e.target.value)}
                        className="w-full p-1.5 mt-1 border rounded font-sans tabular-nums font-bold text-primary text-sm"
                      />
                    ) : (
                      <span className="font-sans tabular-nums font-semibold text-primary">
                        {bundle.capacity_invitations} Undangan
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                {isEditing ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="flex-1 py-2 border border-slate-border rounded text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveEdit(bundle.id)}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEdit(bundle)}
                    className="w-full py-2 bg-surface-container hover:bg-surface-container-high text-primary rounded text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-gold-dark" />
                    <span>Ubah Harga &amp; Kapasitas</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
