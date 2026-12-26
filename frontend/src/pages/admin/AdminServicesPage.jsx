import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Package,
  CheckCircle2,
  Info,
  Upload,
  X,
  Image as ImageIcon,
  Edit2,
  Save,
  Plus,
  Trash2,
  Search,
  Star,
  ChevronLeft,
  ChevronRight,
  Utensils,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { compressImageFile, DEFAULT_MENU_FALLBACK_IMAGE } from '../../services/cateringApi';
import {
  fetchAdminPackageMenuOptions,
  createAdminPackageMenuOption,
  updateAdminPackageMenuOption,
  deleteAdminPackageMenuOption,
} from '../../services/adminApi';
import { getApiErrorMessage } from '../../services/api';
import NumericInput from '../../components/common/NumericInput';
import {
  formatPackageUnit,
  getPackageCoverImagesMap,
  setPackageCoverImage,
  getResolvedPackageStructure,
} from '../../services/catalog2027Helper';

const GROUP_TABS = [
  { key: 'Paket Prasmanan', label: 'Paket Prasmanan', defaultUnit: 'per porsi', defaultMin: 150 },
  { key: 'Paket Nasi Box', label: 'Paket Nasi Box', defaultUnit: 'per box', defaultMin: 50 },
  { key: 'Paket Menu Tradisional', label: 'Menu Tradisional', defaultUnit: 'per porsi', defaultMin: 100 },
  { key: 'Nasi Tumpeng', label: 'Nasi Tumpeng', defaultUnit: 'per paket', defaultMin: 1 },
];

const OPTION_PAGE_SIZE = 12;

export default function AdminServicesPage() {
  const {
    packages2027,
    adminPackages,
    adminServices,
    adminAddPackage,
    adminEditPackage,
    adminRemovePackage,
    showFeedback,
    confirmAction,
  } = useCatering();

  const [sectionTab, setSectionTab] = useState('packages'); // 'packages' | 'options'
  const [activeGroup, setActiveGroup] = useState('Paket Prasmanan');
  const [coverImages, setCoverImages] = useState(() => getPackageCoverImagesMap());
  const [editingCode, setEditingCode] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState(0);
  const [editMinOrder, setEditMinOrder] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploadingCode, setUploadingCode] = useState(null);

  // Create Package state
  const [isAddingPkg, setIsAddingPkg] = useState(false);
  const [newPkgCode, setNewPkgCode] = useState('');
  const [newPkgGroup, setNewPkgGroup] = useState('Paket Prasmanan');
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState(31000);
  const [newPkgUnit, setNewPkgUnit] = useState('per porsi');
  const [newPkgMinOrder, setNewPkgMinOrder] = useState(150);
  const [newPkgDesc, setNewPkgDesc] = useState('');

  // Package Menu Options CRUD state
  const [menuOptions, setMenuOptions] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [optionSearch, setOptionSearch] = useState('');
  const [optionCatFilter, setOptionCatFilter] = useState('all');
  const [optionPage, setOptionPage] = useState(1);
  const [isOptionFormOpen, setIsOptionFormOpen] = useState(false);
  const [editingOption, setEditingOption] = useState(null);
  const [optCode, setOptCode] = useState('');
  const [optName, setOptName] = useState('');
  const [optCategoryId, setOptCategoryId] = useState(1);
  const [optRecommended, setOptRecommended] = useState(false);
  const [optActive, setOptActive] = useState(true);

  const loadMenuOptions = useCallback(async () => {
    setLoadingOptions(true);
    try {
      const res = await fetchAdminPackageMenuOptions({ limit: 300 });
      setMenuOptions(Array.isArray(res.options) ? res.options : []);
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Memuat Opsi Menu Paket',
        message: getApiErrorMessage(err, 'Tidak dapat mengambil opsi menu paket dari backend.'),
      });
    } finally {
      setLoadingOptions(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    if (sectionTab === 'options' && menuOptions.length === 0) {
      loadMenuOptions();
    }
  }, [sectionTab, menuOptions.length, loadMenuOptions]);

  const optionCategories = useMemo(() => {
    const map = new Map();
    menuOptions.forEach((o) => {
      const cid = o.category_id || o.category?.id;
      const cname = o.category?.name || `Kategori #${cid}`;
      if (cid) map.set(Number(cid), { id: Number(cid), name: cname });
    });
    if (map.size === 0) {
      return [
        { id: 1, name: 'Aneka Sup' },
        { id: 2, name: 'Aneka Cah Sayuran' },
        { id: 3, name: 'Aneka Mie' },
        { id: 4, name: 'Aneka Nasi' },
        { id: 5, name: 'Aneka Ayam' },
        { id: 6, name: 'Aneka Ikan' },
        { id: 7, name: 'Aneka Daging' },
        { id: 8, name: 'Aneka Dessert' },
        { id: 9, name: 'Aneka Salad' },
      ];
    }
    return Array.from(map.values()).sort((a, b) => a.id - b.id);
  }, [menuOptions]);

  const filteredOptions = useMemo(() => {
    const q = optionSearch.trim().toLowerCase();
    return menuOptions.filter((o) => {
      const cid = String(o.category_id || o.category?.id || '');
      if (optionCatFilter !== 'all' && cid !== optionCatFilter) return false;
      if (q) {
        const hay = `${o.code || ''} ${o.name || ''} ${o.category?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuOptions, optionSearch, optionCatFilter]);

  const optionTotalPages = Math.max(1, Math.ceil(filteredOptions.length / OPTION_PAGE_SIZE));
  const safeOptionPage = Math.min(optionPage, optionTotalPages);
  const paginatedOptions = filteredOptions.slice(
    (safeOptionPage - 1) * OPTION_PAGE_SIZE,
    safeOptionPage * OPTION_PAGE_SIZE
  );

  const handleCreatePackage = async (e) => {
    e.preventDefault();
    if (!newPkgCode.trim() || !newPkgName.trim() || Number(newPkgPrice) < 1000) {
      showFeedback({
        type: 'error',
        title: 'Data Paket Tidak Valid',
        message: 'Kode paket, nama paket, dan harga minimal Rp1.000 wajib diisi.',
      });
      return;
    }
    setSaving(true);
    try {
      await adminAddPackage({
        code: newPkgCode.trim().toUpperCase(),
        group_name: newPkgGroup,
        name: newPkgName.trim(),
        price: Number(newPkgPrice),
        unit: newPkgUnit.trim() || 'per porsi',
        min_order: Math.max(1, Number(newPkgMinOrder) || 1),
        description: newPkgDesc.trim() || undefined,
        is_active: true,
      });
      setActiveGroup(newPkgGroup);
      setIsAddingPkg(false);
      setNewPkgCode('');
      setNewPkgName('');
      setNewPkgDesc('');
      showFeedback({
        type: 'success',
        title: 'Paket Katalog Ditambahkan',
        message: `${newPkgName.trim()} berhasil disimpan ke database.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menambah Paket',
        message: getApiErrorMessage(err, 'Pastikan kode paket belum terdaftar.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePackage = async (pkg) => {
    if (!pkg.id) {
      showFeedback({
        type: 'error',
        title: 'Backend Belum Terhubung',
        message: 'ID paket database tidak ditemukan.',
      });
      return;
    }
    const ok = await confirmAction({
      title: 'Hapus Paket Katalog',
      message: `Paket "${pkg.name}" (${pkg.code}) akan dihapus permanen dari database. Lanjutkan?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      await adminRemovePackage(pkg.id);
      showFeedback({
        type: 'success',
        title: 'Paket Dihapus',
        message: `${pkg.name} berhasil dihapus dari database.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menghapus Paket',
        message: getApiErrorMessage(err, 'Paket mungkin masih direferensikan oleh data lain.'),
      });
    }
  };

  const resetOptionForm = () => {
    setIsOptionFormOpen(false);
    setEditingOption(null);
    setOptCode('');
    setOptName('');
    setOptCategoryId(optionCategories[0]?.id || 1);
    setOptRecommended(false);
    setOptActive(true);
  };

  const openEditOption = (opt) => {
    setEditingOption(opt);
    setOptCode(opt.code || '');
    setOptName(opt.name || '');
    setOptCategoryId(Number(opt.category_id || opt.category?.id || 1));
    setOptRecommended(Boolean(opt.is_recommended));
    setOptActive(opt.is_active !== false);
    setIsOptionFormOpen(true);
  };

  const handleSaveOption = async (e) => {
    e.preventDefault();
    if (!optCode.trim() || !optName.trim()) {
      showFeedback({
        type: 'error',
        title: 'Data Opsi Menu Tidak Lengkap',
        message: 'Kode item dan nama hidangan wajib diisi.',
      });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: optCode.trim().toUpperCase(),
        category_id: Number(optCategoryId),
        name: optName.trim(),
        is_recommended: Boolean(optRecommended),
        is_active: Boolean(optActive),
      };
      if (editingOption) {
        await updateAdminPackageMenuOption(editingOption.id, payload);
        showFeedback({
          type: 'success',
          title: 'Opsi Menu Diperbarui',
          message: `${optName.trim()} berhasil diperbarui.`,
        });
      } else {
        await createAdminPackageMenuOption(payload);
        showFeedback({
          type: 'success',
          title: 'Opsi Menu Ditambahkan',
          message: `${optName.trim()} berhasil ditambahkan ke katalog pilihan paket.`,
        });
      }
      resetOptionForm();
      await loadMenuOptions();
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menyimpan Opsi Menu',
        message: getApiErrorMessage(err, 'Pastikan kode opsi menu unik dan kategori valid.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOption = async (opt) => {
    const ok = await confirmAction({
      title: 'Hapus Opsi Item Menu',
      message: `Item "${opt.name}" (${opt.code}) akan dihapus permanen. Lanjutkan?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      await deleteAdminPackageMenuOption(opt.id);
      showFeedback({
        type: 'success',
        title: 'Opsi Menu Dihapus',
        message: `${opt.name} berhasil dihapus.`,
      });
      await loadMenuOptions();
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menghapus Opsi Menu',
        message: getApiErrorMessage(err, 'Gagal menghapus item menu paket.'),
      });
    }
  };

  const sourceList = adminPackages.length > 0 ? adminPackages : packages2027;
  const visiblePackages = sourceList.filter((p) => p.group_name === activeGroup);

  const startEdit = (pkg) => {
    setEditingCode(pkg.code);
    setEditName(pkg.name);
    setEditPrice(Number(pkg.price));
    setEditMinOrder(Number(pkg.min_order || 1));
  };

  const handleSaveEdit = async (pkg) => {
    if (!editName.trim() || Number(editPrice) < 1000) {
      showFeedback({
        type: 'error',
        title: 'Data Paket Tidak Valid',
        message: 'Nama paket dan harga minimal Rp1.000 wajib diisi.',
      });
      return;
    }
    if (!pkg.id) {
      showFeedback({
        type: 'error',
        title: 'Backend Belum Terhubung',
        message: 'ID paket database tidak ditemukan. Klik Muat Ulang di Dashboard atau pastikan server backend berjalan.',
      });
      return;
    }
    setSaving(true);
    try {
      await adminEditPackage(pkg.id, {
        name: editName.trim(),
        price: Number(editPrice),
        min_order: Math.max(1, Number(editMinOrder) || 1),
      });
      setEditingCode(null);
      showFeedback({
        type: 'success',
        title: 'Paket Katalog 2027 Diperbarui',
        message: `Perubahan pada ${editName.trim()} berhasil disimpan ke database.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Memperbarui Paket',
        message: getApiErrorMessage(err, 'Gagal menyimpan perubahan paket.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPackageCover = async (pkg, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showFeedback({
        type: 'error',
        title: 'Format File Tidak Didukung',
        message: 'Silakan pilih file gambar JPG, PNG, atau WEBP.',
      });
      return;
    }
    if (!pkg.id) {
      showFeedback({
        type: 'error',
        title: 'Backend Belum Terhubung',
        message: 'ID paket database tidak ditemukan. Pastikan server backend berjalan agar foto dapat disimpan ke database.',
      });
      return;
    }
    setUploadingCode(pkg.code);
    try {
      const compressed = await compressImageFile(file, 720, 0.78);
      await adminEditPackage(pkg.id, { image_url: compressed });
      setPackageCoverImage(pkg.code, null);
      setCoverImages(getPackageCoverImagesMap());
      showFeedback({
        type: 'success',
        title: 'Foto Sampul Paket Disimpan',
        message: `Foto kartu ${pkg.name} berhasil disimpan ke database dan langsung tampil untuk semua pelanggan.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menyimpan Foto Paket',
        message: getApiErrorMessage(err, 'Gagal menyimpan foto sampul paket ke database.'),
      });
    } finally {
      setUploadingCode(null);
    }
  };

  const handleRemovePackageCover = async (pkg) => {
    if (!pkg.id) {
      setPackageCoverImage(pkg.code, null);
      setCoverImages(getPackageCoverImagesMap());
      showFeedback({
        type: 'success',
        title: 'Foto Sampul Dihapus',
        message: `Foto kartu ${pkg.name} dikembalikan ke gambar bawaan.`,
      });
      return;
    }
    setUploadingCode(pkg.code);
    try {
      await adminEditPackage(pkg.id, { image_url: null });
      setPackageCoverImage(pkg.code, null);
      setCoverImages(getPackageCoverImagesMap());
      showFeedback({
        type: 'success',
        title: 'Foto Sampul Dihapus',
        message: `Foto kartu ${pkg.name} berhasil dihapus dari database dan dikembalikan ke gambar bawaan.`,
      });
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menghapus Foto Paket',
        message: getApiErrorMessage(err, 'Gagal menghapus foto sampul paket di database.'),
      });
    } finally {
      setUploadingCode(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Paket Katalog Resmi 2027
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
            Kelola paket Katalog 2027 (Prasmanan, Nasi Box, Menu Tradisional, Tumpeng) serta daftar opsi item hidangan per kategori.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSectionTab('packages')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              sectionTab === 'packages'
                ? 'bg-primary text-white shadow-sm'
                : 'bg-white border border-slate-border text-primary hover:bg-surface-container'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-gold-accent" />
            <span>Daftar Paket</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('options')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              sectionTab === 'options'
                ? 'bg-primary text-white shadow-sm'
                : 'bg-white border border-slate-border text-primary hover:bg-surface-container'
            }`}
          >
            <Utensils className="w-3.5 h-3.5 text-gold-accent" />
            <span>Opsi Item Menu Paket</span>
          </button>
        </div>
      </div>

      {sectionTab === 'packages' ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-border pb-3">
            {/* Category Group Tabs */}
            <div className="flex flex-wrap gap-2">
              {GROUP_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveGroup(tab.key)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    activeGroup === tab.key
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-white border border-slate-border text-primary hover:bg-surface-container'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const tabCfg = GROUP_TABS.find((t) => t.key === activeGroup) || GROUP_TABS[0];
                setNewPkgGroup(tabCfg.key);
                setNewPkgUnit(tabCfg.defaultUnit);
                setNewPkgMinOrder(tabCfg.defaultMin);
                setIsAddingPkg((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-navy-dark text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 text-gold-accent" />
              <span>Tambah Paket Baru</span>
            </button>
          </div>

          {isAddingPkg && (
            <div className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-slate-border pb-2">
                <h2 className="font-serif text-lg font-bold text-primary">
                  Tambah Paket Katalog 2027 Baru
                </h2>
                <button
                  type="button"
                  onClick={() => setIsAddingPkg(false)}
                  className="text-slate-muted hover:text-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form noValidate onSubmit={handleCreatePackage} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-primary">Kode Paket *</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={newPkgCode}
                    onChange={(e) => setNewPkgCode(e.target.value)}
                    placeholder="Contoh: P21"
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-primary">Kelompok Paket *</label>
                  <select
                    value={newPkgGroup}
                    onChange={(e) => setNewPkgGroup(e.target.value)}
                    className="w-full p-2.5 rounded border border-slate-border bg-white outline-none focus:border-primary"
                  >
                    {GROUP_TABS.map((t) => (
                      <option key={t.key} value={t.key}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-primary">Nama Paket *</label>
                  <input
                    type="text"
                    required
                    value={newPkgName}
                    onChange={(e) => setNewPkgName(e.target.value)}
                    placeholder="Contoh: Paket Prasmanan VIP"
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-primary">Harga Satuan (Rp) *</label>
                  <NumericInput
                    thousands
                    value={newPkgPrice}
                    onChange={setNewPkgPrice}
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-primary">Satuan *</label>
                  <input
                    type="text"
                    value={newPkgUnit}
                    onChange={(e) => setNewPkgUnit(e.target.value)}
                    placeholder="per porsi / per box / per paket"
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-primary">Minimal Order *</label>
                  <NumericInput
                    value={newPkgMinOrder}
                    onChange={setNewPkgMinOrder}
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary font-bold"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 space-y-1">
                  <label className="font-bold text-primary">Deskripsi (Opsional)</label>
                  <input
                    type="text"
                    value={newPkgDesc}
                    onChange={(e) => setNewPkgDesc(e.target.value)}
                    placeholder="Keterangan singkat paket..."
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-2 border-t border-slate-border">
                  <button
                    type="button"
                    onClick={() => setIsAddingPkg(false)}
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

      {/* Katalog 2027 Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visiblePackages.map((pkg) => {
          const resolved = getResolvedPackageStructure(pkg.code);
          const summaryLines = resolved?.summaryLines || [];
          const fixedInclusions = resolved?.fixedInclusions || [];
          const dbCover = pkg.image_url || pkg.image || null;
          const customCover = dbCover || coverImages[pkg.code] || null;
          const previewSrc = customCover || DEFAULT_MENU_FALLBACK_IMAGE;
          const isUploading = uploadingCode === pkg.code;
          const isEditing = editingCode === pkg.code;

          return (
            <div
              key={pkg.code}
              className="bg-white rounded-xl border border-slate-border shadow-sm p-5 sm:p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container text-primary">
                      {pkg.code} • {pkg.group_name}
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="mt-1.5 w-full px-3 py-1.5 rounded border border-primary text-base font-serif font-bold text-primary outline-none"
                      />
                    ) : (
                      <h2 className="font-serif text-xl font-bold text-primary mt-1.5">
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
                        onClick={() => handleDeletePackage(pkg)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer"
                        title="Hapus Paket"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <Package className="w-5 h-5 text-gold-dark shrink-0" />
                  )}
                </div>

                {/* Cover Photo Upload (Displayed on Customer /menu Cards) */}
                {pkg.group_name !== 'Nasi Tumpeng' && (
                  <div className="p-3 rounded-lg bg-surface-container-low border border-slate-border flex items-center gap-3.5">
                    <div className="w-20 h-14 rounded-lg border border-slate-border overflow-hidden bg-white shrink-0">
                      <img
                        src={previewSrc}
                        alt={pkg.name}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_MENU_FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <p className="text-[11px] font-semibold text-primary flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                        <span>Foto Kartu Halaman Menu</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-primary text-primary hover:bg-surface-container text-[11px] font-semibold transition-colors ${
                            isUploading ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                          }`}
                        >
                          <Upload className="w-3 h-3 text-gold-dark" />
                          <span>
                            {isUploading ? 'Menyimpan...' : customCover ? 'Ganti Foto' : 'Upload Foto'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploading}
                            onChange={(e) => handleUploadPackageCover(pkg, e)}
                            className="hidden"
                          />
                        </label>
                        {customCover && (
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => handleRemovePackageCover(pkg)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 cursor-pointer disabled:opacity-60"
                          >
                            <X className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {isEditing ? (
                  <div className="p-3.5 rounded-lg bg-surface-container-low border border-primary/40 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-primary uppercase">Harga (Rp)</label>
                        <NumericInput
                          thousands
                          value={editPrice}
                          onChange={setEditPrice}
                          className="w-full px-3 py-1.5 rounded border border-slate-border bg-white text-sm font-bold text-primary font-sans tabular-nums outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-primary uppercase">Minimal Order</label>
                        <NumericInput
                          value={editMinOrder}
                          onChange={setEditMinOrder}
                          className="w-full px-3 py-1.5 rounded border border-slate-border bg-white text-sm font-bold text-primary font-sans tabular-nums outline-none focus:border-primary"
                        />
                      </div>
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
                        <span>{saving ? 'Menyimpan...' : 'Simpan ke DB'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-lg bg-surface-container-low border border-slate-border flex flex-wrap items-baseline justify-between gap-2 font-sans tabular-nums">
                    <div>
                      <span className="text-2xl font-extrabold text-primary">
                        Rp{Number(pkg.price).toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-slate-muted ml-1">
                        {formatPackageUnit(pkg.unit)}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-primary bg-white px-2.5 py-1 rounded border border-slate-border">
                      Min. {pkg.min_order} {pkg.unit?.replace(/^per\s+/i, '') || 'pax'}
                      {pkg.capacity ? ` • ${pkg.capacity} orang` : ''}
                    </span>
                  </div>
                )}

                {summaryLines.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      Komponen Pilihan Menu:
                    </p>
                    <ul className="space-y-1 text-xs text-on-surface-variant">
                      {summaryLines.map((line, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                            <span>{line.label}</span>
                          </span>
                          <span className="text-[11px] text-slate-muted shrink-0">
                            {line.countText}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {fixedInclusions.length > 0 && (
                  <div className="pt-2 border-t border-slate-border text-xs text-slate-muted">
                    <strong className="text-primary">Sudah termasuk:</strong>{' '}
                    {fixedInclusions.join(', ')}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Master Service Types Summary */}
      {adminServices.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-border p-5 space-y-3">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm">
            <Info className="w-4 h-4 text-gold-dark shrink-0" />
            <span>Master Kategori Layanan Terdaftar di Database</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {adminServices.map((svc) => (
              <span
                key={svc.id}
                className="text-xs px-3 py-1.5 rounded-lg bg-surface-container border border-slate-border text-primary font-medium"
              >
                {svc.name} ({svc.code})
              </span>
            ))}
          </div>
        </div>
      )}
        </>
      ) : (
        /* PACKAGE MENU OPTIONS CRUD TAB */
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-muted">
              Kelola daftar hidangan pilihan di dalam paket prasmanan (Aneka Sup, Ayam, Daging, Ikan, Nasi, Mie, Cah Sayuran, Dessert, Salad).
            </p>
            <button
              type="button"
              onClick={() => {
                resetOptionForm();
                setIsOptionFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-navy-dark text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 text-gold-accent" />
              <span>Tambah Item Opsi Menu</span>
            </button>
          </div>

          {isOptionFormOpen && (
            <div className="bg-white border-2 border-primary/20 rounded-xl p-5 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-slate-border pb-2">
                <h2 className="font-serif text-lg font-bold text-primary">
                  {editingOption ? `Edit Opsi Menu: ${editingOption.name}` : 'Tambah Opsi Item Menu'}
                </h2>
                <button
                  type="button"
                  onClick={resetOptionForm}
                  className="text-slate-muted hover:text-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form noValidate onSubmit={handleSaveOption} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-primary">Kode Item *</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={optCode}
                    onChange={(e) => setOptCode(e.target.value)}
                    placeholder="Contoh: M121"
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-primary">Kategori *</label>
                  <select
                    value={optCategoryId}
                    onChange={(e) => setOptCategoryId(Number(e.target.value))}
                    className="w-full p-2.5 rounded border border-slate-border bg-white outline-none focus:border-primary"
                  >
                    {optionCategories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-primary">Nama Hidangan *</label>
                  <input
                    type="text"
                    required
                    value={optName}
                    onChange={(e) => setOptName(e.target.value)}
                    placeholder="Contoh: Sup Kimlo Spesial"
                    className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
                  />
                </div>
                <div className="flex items-center gap-4 sm:col-span-3">
                  <label className="inline-flex items-center gap-2 font-semibold text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRecommended}
                      onChange={(e) => setOptRecommended(e.target.checked)}
                      className="w-4 h-4 accent-primary"
                    />
                    <span>Menu Rekomendasi (Recommended)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 font-semibold text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optActive}
                      onChange={(e) => setOptActive(e.target.checked)}
                      className="w-4 h-4 accent-primary"
                    />
                    <span>Aktif Tampil</span>
                  </label>
                </div>
                <div className="sm:col-span-3 flex justify-end gap-2 pt-2 border-t border-slate-border">
                  <button
                    type="button"
                    onClick={resetOptionForm}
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
                    <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Filter & Search Toolbar */}
          <div className="bg-white border border-slate-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={optionSearch}
                onChange={(e) => {
                  setOptionSearch(e.target.value);
                  setOptionPage(1);
                }}
                placeholder="Cari kode atau nama hidangan..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-border text-xs outline-none focus:border-primary"
              />
            </div>

            <select
              value={optionCatFilter}
              onChange={(e) => {
                setOptionCatFilter(e.target.value);
                setOptionPage(1);
              }}
              className="px-3 py-2 rounded-lg border border-slate-border bg-white text-xs font-semibold text-primary outline-none focus:border-primary"
            >
              <option value="all">Semua Kategori ({menuOptions.length})</option>
              {optionCategories.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Options Table */}
          <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-surface-container-low border-b border-slate-border text-[11px] uppercase tracking-wider text-slate-muted">
                    <th className="py-3 px-4 font-bold">Kode</th>
                    <th className="py-3 px-4 font-bold">Nama Hidangan</th>
                    <th className="py-3 px-4 font-bold">Kategori</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-border text-xs">
                  {loadingOptions ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-muted">
                        Memuat daftar opsi menu...
                      </td>
                    </tr>
                  ) : paginatedOptions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-muted">
                        Tidak ada item opsi menu yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedOptions.map((opt) => (
                      <tr key={opt.id} className="hover:bg-surface-container-low/60">
                        <td className="py-3 px-4 font-mono font-bold text-primary">{opt.code}</td>
                        <td className="py-3 px-4 font-semibold text-primary">
                          <span className="inline-flex items-center gap-1.5">
                            <span>{opt.name}</span>
                            {opt.is_recommended && (
                              <Star className="w-3.5 h-3.5 text-gold-dark fill-gold-accent" title="Recommended" />
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-muted">{opt.category?.name || `Kategori #${opt.category_id}`}</td>
                        <td className="py-3 px-4">
                          {opt.is_active !== false ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                              Aktif
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-border font-semibold text-[11px]">
                              Nonaktif
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditOption(opt)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-border hover:border-primary text-primary font-semibold cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3 text-gold-dark" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOption(opt)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 bg-surface-container-low border-t border-slate-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-muted">
              <span>
                Menampilkan <strong>{paginatedOptions.length}</strong> dari{' '}
                <strong>{filteredOptions.length}</strong> item (Halaman {safeOptionPage} dari {optionTotalPages})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeOptionPage <= 1}
                  onClick={() => setOptionPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-border bg-white text-primary font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={safeOptionPage >= optionTotalPages}
                  onClick={() => setOptionPage((p) => Math.min(optionTotalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-border bg-white text-primary font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
