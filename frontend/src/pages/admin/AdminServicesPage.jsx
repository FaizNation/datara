import React, { useState } from 'react';
import { Save, CheckCircle2, Edit2, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { getApiErrorMessage } from '../../services/api';

export default function AdminServicesPage() {
  const {
    adminMenus,
    adminServices,
    adminEditMenu,
    adminAddService,
    adminEditService,
    adminRemoveService,
    showFeedback,
    confirmAction,
  } = useCatering();

  // Prasmanan tier menus (service.code === 'prasmanan')
  const prasmananMenus = adminMenus.filter((m) => m.service?.code === 'prasmanan');

  const [editingMenuId, setEditingMenuId] = useState(null);
  const [tempPrice, setTempPrice] = useState('');
  const [tempDesc, setTempDesc] = useState('');

  // Master Service CRUD state (/api/admin/services)
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [svcCode, setSvcCode] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcType, setSvcType] = useState('buffet');
  const [svcDesc, setSvcDesc] = useState('');

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const notify = (msg, isErr = false) => {
    if (isErr) {
      setErrorMessage(msg);
      setSuccessMessage('');
      showFeedback({ type: 'error', title: 'Gagal Menyimpan Layanan', message: msg });
    } else {
      setSuccessMessage(msg);
      setErrorMessage('');
      setTimeout(() => setSuccessMessage(''), 3000);
      showFeedback({ type: 'success', title: 'Layanan Berhasil Diperbarui', message: msg });
    }
  };

  const startEditPrasmanan = (menu) => {
    setEditingMenuId(menu.id);
    setTempPrice(Number(menu.price_per_portion));
    setTempDesc(menu.description || '');
  };

  const handleSavePrasmanan = async (id) => {
    if (!Number(tempPrice) || Number(tempPrice) < 10000) {
      notify('Harga per porsi wajib diisi minimal Rp10.000.', true);
      return;
    }
    setSaving(true);
    try {
      await adminEditMenu(id, {
        price_per_portion: Number(tempPrice),
        description: tempDesc,
      });
      setEditingMenuId(null);
      notify('Harga & rincian paket prasmanan berhasil diperbarui ke database!');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal memperbarui harga paket prasmanan.'), true);
    } finally {
      setSaving(false);
    }
  };

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setSvcCode('');
    setSvcName('');
    setSvcType('buffet');
    setSvcDesc('');
    setShowServiceForm(false);
  };

  const startEditMasterService = (svc) => {
    setEditingServiceId(svc.id);
    setSvcCode(svc.code);
    setSvcName(svc.name);
    setSvcType(svc.service_type);
    setSvcDesc(svc.description || '');
    setShowServiceForm(true);
  };

  const handleSaveMasterService = async (e) => {
    e.preventDefault();
    if (!svcCode.trim() || !svcName.trim()) {
      notify('Kode layanan dan nama layanan wajib diisi.', true);
      return;
    }
    setSaving(true);
    try {
      if (editingServiceId) {
        await adminEditService(editingServiceId, {
          code: svcCode.trim(),
          name: svcName.trim(),
          service_type: svcType,
          description: svcDesc.trim(),
        });
        notify('Kategori layanan berhasil diperbarui.');
      } else {
        await adminAddService({
          code: svcCode.trim(),
          name: svcName.trim(),
          service_type: svcType,
          description: svcDesc.trim(),
          is_active: true,
        });
        notify('Kategori layanan baru berhasil ditambahkan.');
      }
      resetServiceForm();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Gagal menyimpan kategori layanan.'), true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMasterService = async (svc) => {
    const ok = await confirmAction({
      title: 'Hapus Layanan',
      message: `Layanan "${svc.name}" akan dihapus. Lanjutkan?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      await adminRemoveService(svc.id);
      notify(`Layanan "${svc.name}" berhasil dihapus.`);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Layanan tidak dapat dihapus karena masih digunakan oleh menu.'), true);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-primary">
          Manajemen Layanan &amp; Harga Prasmanan
        </h1>
        <p className="text-xs sm:text-sm text-slate-muted">
          Perubahan harga paket prasmanan dan kategori layanan langsung tersimpan ke database MySQL serta memperbarui kalkulasi rekomendasi tamu.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* SECTION 1: PRASMANAN TIER DYNAMIC PRICING */}
      <div className="space-y-4">
        <h2 className="font-serif text-xl font-bold text-primary">
          Paket Prasmanan Utama ({prasmananMenus.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {prasmananMenus.map((m) => {
            const isEditing = editingMenuId === m.id;
            const priceNum = Number(m.price_per_portion || 0);
            const inclusions = (m.description || '')
              .split(',')
              .map((item) => item.trim().replace(/\.$/, ''))
              .filter(Boolean);

            return (
              <div
                key={m.id}
                className="bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gold-dark bg-gold-soft px-2.5 py-0.5 rounded">
                      {m.category?.name || 'Paket Prasmanan'}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-primary mt-1">
                      {m.name}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-muted">Min 100 Undangan</span>
                </div>

                {isEditing ? (
                  <div className="space-y-3 p-4 rounded-lg bg-surface-container">
                    <div>
                      <label className="text-[11px] font-bold text-primary block mb-1">
                        Harga Per Porsi (Rp)
                      </label>
                      <input
                        type="number"
                        min="10000"
                        step="1000"
                        value={tempPrice}
                        onChange={(e) => setTempPrice(e.target.value)}
                        className="w-40 px-2.5 py-1.5 rounded border border-slate-border font-sans tabular-nums font-bold text-primary text-sm outline-none focus:border-primary"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-primary block mb-1">
                        Komposisi Sajian (pisahkan dengan koma)
                      </label>
                      <textarea
                        rows={2}
                        value={tempDesc}
                        onChange={(e) => setTempDesc(e.target.value)}
                        className="w-full p-2 rounded border border-slate-border text-xs outline-none focus:border-primary"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingMenuId(null)}
                        className="px-3 py-1.5 rounded border border-slate-border bg-white text-xs font-semibold cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSavePrasmanan(m.id)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-slate-muted leading-relaxed">{m.description}</p>

                    <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-slate-muted block">Harga Satuan Terkini:</span>
                        <span className="font-sans tabular-nums text-2xl font-extrabold text-primary">
                          Rp{priceNum.toLocaleString('id-ID')}
                          <span className="text-xs font-normal text-slate-muted"> / porsi</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEditPrasmanan(m)}
                        className="px-3 py-1.5 bg-white border border-slate-border hover:bg-surface-container text-primary rounded text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-gold-dark" />
                        <span>Ubah Harga</span>
                      </button>
                    </div>
                  </>
                )}

                {inclusions.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                    <p className="font-bold text-primary text-[11px] uppercase">Daftar Menu:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {inclusions.map((inc, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                          {inc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: MASTER SERVICES CRUD (/api/admin/services) */}
      <div className="space-y-4 pt-6 border-t border-slate-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-primary">
              Kategori Layanan Utama ({adminServices.length})
            </h2>
            <p className="text-xs text-slate-muted">
              Data master jenis layanan (`/api/admin/services`) yang mengelompokkan menu buffet dan gubukan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetServiceForm();
              setShowServiceForm(true);
            }}
            className="inline-flex items-center gap-1.5 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-gold-accent" />
            <span>Tambah Kategori Layanan</span>
          </button>
        </div>

        {showServiceForm && (
          <form noValidate onSubmit={handleSaveMasterService} className="bg-white border-2 border-primary/20 rounded-xl p-5 space-y-4 text-xs">
            <h3 className="font-serif text-base font-bold text-primary border-b pb-2">
              {editingServiceId ? 'Edit Kategori Layanan' : 'Tambah Kategori Layanan Baru'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-primary">Kode Layanan *</label>
                <input
                  type="text"
                  required
                  value={svcCode}
                  onChange={(e) => setSvcCode(e.target.value)}
                  placeholder="misal: dessert_corner"
                  className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-primary">Nama Layanan *</label>
                <input
                  type="text"
                  required
                  value={svcName}
                  onChange={(e) => setSvcName(e.target.value)}
                  placeholder="misal: Pondokan Spesial"
                  className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-primary">Tipe Layanan *</label>
                <select
                  value={svcType}
                  onChange={(e) => setSvcType(e.target.value)}
                  className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
                >
                  <option value="buffet">Buffet (Prasmanan)</option>
                  <option value="joglo">Joglo (Gubukan)</option>
                </select>
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label className="font-bold text-primary">Deskripsi</label>
                <input
                  type="text"
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  placeholder="Keterangan singkat kategori layanan..."
                  className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={resetServiceForm}
                className="px-3 py-1.5 rounded border border-slate-border hover:bg-slate-50 font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded bg-primary hover:bg-navy-dark text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                Simpan Layanan
              </button>
            </div>
          </form>
        )}

        <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
              <tr>
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Nama Layanan</th>
                <th className="py-3 px-4">Tipe</th>
                <th className="py-3 px-4">Deskripsi</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminServices.map((svc) => (
                <tr key={svc.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-primary">{svc.code}</td>
                  <td className="py-3 px-4 font-bold text-primary">{svc.name}</td>
                  <td className="py-3 px-4 uppercase text-[11px] font-semibold">{svc.service_type}</td>
                  <td className="py-3 px-4 text-slate-muted">{svc.description}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => startEditMasterService(svc)}
                      className="p-1 text-slate-500 hover:text-primary cursor-pointer"
                      title="Edit Layanan"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMasterService(svc)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Hapus Layanan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
