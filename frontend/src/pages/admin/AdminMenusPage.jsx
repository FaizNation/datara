import React, { useState, useMemo } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Upload,
  X,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { getApiErrorMessage } from '../../services/api';
import { resolveMenuImage, DEFAULT_MENU_FALLBACK_IMAGE } from '../../services/cateringApi';

/**
 * Compress a local image File into a lightweight JPEG data URL (max width 640px)
 * so it stays well within Express's 2MB JSON body limit.
 */
function compressImageFile(file, maxWidth = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Format file gambar tidak didukung.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminMenusPage() {
  const {
    adminMenus,
    adminServices,
    adminAddMenu,
    adminEditMenu,
    adminRemoveMenu,
  } = useCatering();

  const [filterService, setFilterService] = useState('all'); // 'all' | 'prasmanan' | 'joglo'
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  // Derive available categories from existing menus (with seeded fallback IDs 1, 2, 3)
  const categories = useMemo(() => {
    const map = new Map([
      [1, { id: 1, name: 'Paket Prasmanan', service_code: 'prasmanan' }],
      [2, { id: 2, name: 'Gubukan Nusantara', service_code: 'joglo' }],
      [3, { id: 3, name: 'Gubukan Dessert & Minuman', service_code: 'joglo' }],
    ]);
    adminMenus.forEach((m) => {
      if (m.category?.id) {
        map.set(m.category.id, {
          id: m.category.id,
          name: m.category.name,
          service_code: m.service?.code || 'joglo',
        });
      }
    });
    return Array.from(map.values());
  }, [adminMenus]);

  const jogloServiceId = adminServices.find((s) => s.code === 'joglo')?.id || 2;

  // Form states
  const [name, setName] = useState('');
  const [serviceId, setServiceId] = useState(jogloServiceId);
  const [categoryId, setCategoryId] = useState(2);
  const [price, setPrice] = useState(10000);
  const [imageUrl, setImageUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const showMessage = (text, type = 'success') => {
    setNotice({ type, text });
    if (type === 'success') {
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const resetForm = () => {
    setName('');
    setServiceId(jogloServiceId);
    setCategoryId(2);
    setPrice(10000);
    setImageUrl('');
    setUploadedFileName('');
    setDescription('');
    setIsActive(true);
    setIsAdding(false);
    setEditingId(null);
  };

  const handleEditClick = (menu) => {
    setEditingId(menu.id);
    setName(menu.name);
    setServiceId(menu.service_id || menu.service?.id || jogloServiceId);
    setCategoryId(menu.category_id || menu.category?.id || 2);
    setPrice(Number(menu.price_per_portion));
    setImageUrl(menu.image_url || '');
    setUploadedFileName(menu.image_url?.startsWith('data:image/') ? 'Gambar lokal tersimpan' : '');
    setDescription(menu.description || '');
    setIsActive(menu.is_active !== false);
    setIsAdding(false);
  };

  const handleLocalFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showMessage('Silakan pilih file gambar (JPG, PNG, atau WEBP).', 'error');
      return;
    }
    try {
      const compressedDataUrl = await compressImageFile(file);
      setImageUrl(compressedDataUrl);
      setUploadedFileName(file.name);
    } catch (err) {
      showMessage(err.message || 'Gagal memproses file gambar.', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        service_id: Number(serviceId),
        category_id: Number(categoryId),
        name: name.trim(),
        price_per_portion: Number(price),
        image_url: imageUrl.trim() || null,
        description: description.trim(),
        is_active: Boolean(isActive),
      };

      if (editingId) {
        await adminEditMenu(editingId, payload);
        showMessage(`Menu "${name}" beserta fotonya berhasil diperbarui.`);
      } else {
        await adminAddMenu(payload);
        showMessage(`Menu baru "${name}" berhasil ditambahkan.`);
      }
      resetForm();
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menyimpan data menu.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Hapus menu "${item.name}" dari database?`)) return;
    try {
      await adminRemoveMenu(item.id);
      showMessage(`Menu "${item.name}" berhasil dihapus.`);
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menghapus menu.'), 'error');
    }
  };

  const displayedMenus = adminMenus.filter((m) => {
    if (filterService === 'all') return true;
    return m.service?.code === filterService;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Manajemen Katalog Menu &amp; Foto
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Kelola seluruh item menu Prasmanan dan Gubokan Joglo beserta foto produk (`/api/admin/menus`).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setIsAdding(true);
          }}
          className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-gold-accent" />
          <span>Tambah Menu Baru</span>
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

      {/* Service Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `Semua Menu (${adminMenus.length})` },
          {
            key: 'joglo',
            label: `Gubokan Joglo (${adminMenus.filter((m) => m.service?.code === 'joglo').length})`,
          },
          {
            key: 'prasmanan',
            label: `Prasmanan (${adminMenus.filter((m) => m.service?.code === 'prasmanan').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterService(tab.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterService === tab.key
                ? 'bg-primary text-white'
                : 'bg-white border border-slate-border text-slate-muted hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ADD / EDIT FORM */}
      {(isAdding || editingId) && (
        <div className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4">
          <h3 className="font-serif text-lg font-bold text-primary border-b pb-2">
            {editingId ? 'Edit Data & Foto Menu' : 'Tambah Menu Baru'}
          </h3>

          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-primary">Nama Menu *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Siomay Bandung Tenggiri"
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Jenis Layanan *</label>
              <select
                value={serviceId}
                onChange={(e) => {
                  const nextSvcId = Number(e.target.value);
                  setServiceId(nextSvcId);
                  const svc = adminServices.find((s) => s.id === nextSvcId);
                  if (svc?.code === 'prasmanan') {
                    setCategoryId(1);
                  } else if (categoryId === 1) {
                    setCategoryId(2);
                  }
                }}
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              >
                {adminServices.length > 0 ? (
                  adminServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))
                ) : (
                  <>
                    <option value={1}>Prasmanan</option>
                    <option value={2}>Joglo / Gubukan</option>
                  </>
                )}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Kategori Menu *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Harga Satuan Per Porsi (Rp) *</label>
              <input
                type="number"
                min="1000"
                step="500"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full p-2 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
              />
            </div>

            {/* LOCAL FILE UPLOAD + LIVE PREVIEW */}
            <div className="sm:col-span-2 space-y-2.5 p-4 rounded-lg bg-surface-container-low border border-slate-border">
              <label className="font-bold text-primary flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-gold-dark" />
                <span>Foto Menu</span>
              </label>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Preview Box */}
                <div className="w-28 h-20 rounded-lg border border-slate-border overflow-hidden bg-white flex items-center justify-center shrink-0">
                  {imageUrl.trim() ? (
                    <img
                      src={imageUrl.trim()}
                      alt="Preview Foto Menu"
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-slate-400 space-y-1 p-2">
                      <ImageIcon className="w-5 h-5 mx-auto" />
                      <span className="text-[10px] block leading-tight">Belum ada foto</span>
                    </div>
                  )}
                </div>

                {/* Actions & File Status */}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-primary bg-white hover:bg-surface-container text-primary font-semibold cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5 text-gold-dark" />
                      <span>{imageUrl.trim() ? 'Ganti Gambar' : 'Pilih Gambar dari Perangkat'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLocalFileChange}
                        className="hidden"
                      />
                    </label>

                    {imageUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl('');
                          setUploadedFileName('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Hapus Foto</span>
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-muted">
                    {uploadedFileName
                      ? `File terpilih: ${uploadedFileName}`
                      : 'Mendukung format JPG, PNG, atau WEBP. Gambar otomatis dikompresi agar ringan disimpan.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-primary">Deskripsi Masakan</label>
              <textarea
                rows="2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Penjelasan komposisi bahan, rasa, dan penyajian..."
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t">
              <label className="inline-flex items-center gap-2 font-semibold text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Menu Aktif Ditampilkan di Katalog</span>
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-1.5 rounded border border-slate-border hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded bg-primary hover:bg-navy-dark text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Menu'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MENUS TABLE */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
              <tr>
                <th className="py-3 px-4">Foto</th>
                <th className="py-3 px-4">Nama Menu</th>
                <th className="py-3 px-4">Layanan</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Harga / Porsi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Deskripsi</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedMenus.map((item) => {
                const isJoglo = item.service?.code === 'joglo';
                const previewSrc = item.image_url || (isJoglo ? resolveMenuImage(item) : null);

                return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      {previewSrc ? (
                        <img
                          src={previewSrc}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                          }}
                          className="w-12 h-9 object-cover rounded border border-slate-border"
                        />
                      ) : (
                        <div className="w-12 h-9 rounded border border-dashed border-slate-300 bg-surface-container flex items-center justify-center text-slate-400">
                          <ImageIcon className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-primary">{item.name}</td>
                    <td className="py-3 px-4">{item.service?.name || '-'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                        {item.category?.name || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-sans tabular-nums font-bold text-primary">
                      Rp{Number(item.price_per_portion || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.is_active !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.is_active !== false ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-muted max-w-xs truncate">{item.description}</td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        className="p-1 hover:text-primary rounded text-slate-500 cursor-pointer"
                        title="Edit Menu & Foto"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1 hover:text-rose-600 rounded text-slate-400 cursor-pointer"
                        title="Hapus Menu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
