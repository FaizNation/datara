import React, { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Search, Check, Sparkles, ArrowRight, ArrowLeft } from 'lucide-react';
import { useCatering } from '../context/CateringContext';
import BookingStepper from '../components/common/BookingStepper';
import NumericInput from '../components/common/NumericInput';
import {
  formatPackageUnit,
  getResolvedPackageStructure,
} from '../services/catalog2027Helper';

export default function CustomizeMenuPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { catalogDraft, setCatalogDraft, showFeedback } = useCatering();

  const resolved = getResolvedPackageStructure(code);
  const pkg = resolved?.pkg || null;
  const selectableComponents = useMemo(() => resolved?.selectableComponents || [], [resolved]);
  const fixedInclusions = resolved?.fixedInclusions || [];

  const [activeCompIdx, setActiveCompIdx] = useState(0);
  const [subCategoryFilter, setSubCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Ensure draft is synced with this package
  const currentDraft =
    catalogDraft && catalogDraft.packageCode === code
      ? catalogDraft
      : {
          packageCode: code,
          quantity: pkg?.min_order || 1,
          selections: {},
          addons: catalogDraft?.addons || {},
        };

  const selections = currentDraft.selections || {};
  const quantity = currentDraft.quantity;

  const activeComp = selectableComponents[activeCompIdx] || selectableComponents[0] || null;

  // Sub-categories inside the active component (e.g. "Aneka Cah" & "Aneka Mie")
  const subCategories = useMemo(() => {
    if (!activeComp?.optionsList) return [];
    return [...new Set(activeComp.optionsList.map((o) => o.category).filter(Boolean))];
  }, [activeComp]);

  const effectiveSubCat =
    subCategories.includes(subCategoryFilter) ? subCategoryFilter : 'all';

  const visibleOptions = useMemo(() => {
    if (!activeComp?.optionsList) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeComp.optionsList.filter((opt) => {
      if (effectiveSubCat !== 'all' && opt.category !== effectiveSubCat) return false;
      if (q && !opt.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activeComp, effectiveSubCat, searchQuery]);

  if (!resolved || !pkg) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-primary">Paket Tidak Ditemukan</h2>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 bg-primary text-white text-sm px-6 py-2.5 rounded-lg font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Katalog Paket</span>
        </Link>
      </div>
    );
  }

  const isBundlePackage = pkg.group_name === 'Paket Bundling';

  const updateDraft = (updater) => {
    setCatalogDraft((prev) => {
      const base =
        prev && prev.packageCode === code
          ? prev
          : {
              packageCode: code,
              quantity: pkg.min_order || 1,
              selections: {},
              addons: prev?.addons || {},
            };
      return updater(base);
    });
  };

  const handleSelectOption = (comp, option) => {
    const maxSelect = comp.selection_count || 1;
    updateDraft((base) => {
      const prevPicked = base.selections?.[comp.id] || [];
      const alreadyPicked = prevPicked.some((item) => item.id === option.id);

      let nextPicked;
      if (alreadyPicked) {
        nextPicked = prevPicked.filter((item) => item.id !== option.id);
      } else if (maxSelect === 1) {
        // Single-slot selection swaps cleanly on click
        nextPicked = [option];
      } else if (prevPicked.length < maxSelect) {
        nextPicked = [...prevPicked, option];
      } else {
        nextPicked = [...prevPicked.slice(1), option];
      }

      return {
        ...base,
        selections: {
          ...base.selections,
          [comp.id]: nextPicked,
        },
      };
    });
  };

  const handleAutoFillPopular = () => {
    updateDraft((base) => {
      const nextSelections = { ...base.selections };
      selectableComponents.forEach((comp) => {
        const existing = nextSelections[comp.id] || [];
        if (existing.length > 0) return;
        const limit = comp.selection_count || 1;
        const popularFirst = [
          ...comp.optionsList.filter((o) => o.popular),
          ...comp.optionsList.filter((o) => !o.popular),
        ];
        if (popularFirst.length > 0) {
          nextSelections[comp.id] = popularFirst.slice(0, limit);
        }
      });
      return { ...base, selections: nextSelections };
    });

    showFeedback({
      type: 'success',
      title: 'Menu Terisi Otomatis',
      message: 'Kategori yang masih kosong telah diisi dengan menu paling favorit dari koki Reza Catering. Anda tetap bisa mengubahnya kapan saja.',
    });
  };

  const handleQuantityChange = (val) => {
    updateDraft((base) => ({ ...base, quantity: val }));
  };

  const totalPickedCount = selectableComponents.reduce(
    (sum, c) => sum + (selections[c.id]?.length || 0),
    0
  );
  const unpickedCategories = selectableComponents.filter(
    (c) => (selections[c.id]?.length || 0) === 0
  );
  const packageSubtotal = (Number(quantity) || 0) * Number(pkg?.price || 0);

  const validateAndNavigate = (targetPath) => {
    const qtyNum = Number(quantity) || 0;
    if (qtyNum < pkg.min_order) {
      showFeedback({
        type: 'error',
        title: 'Jumlah Pesanan Kurang dari Minimal',
        message: `Minimal pemesanan untuk ${pkg.name} adalah ${pkg.min_order} ${pkg.unit.replace(/^per\s+/i, '')}.`,
      });
      return;
    }

    if (unpickedCategories.length > 0) {
      showFeedback({
        type: 'error',
        title: 'Ada Kategori Menu yang Belum Dipilih',
        message: `Silakan pilih menu untuk kategori: ${unpickedCategories.map((c) => c.label).join(', ')} (atau klik tombol "Isi Otomatis Rekomendasi Koki").`,
      });
      return;
    }

    navigate(targetPath);
  };

  const handleNextStep = () =>
    validateAndNavigate(isBundlePackage ? '/menu/ringkasan' : '/menu/tambahan');

  return (
    <div className="bg-surface-container-low min-h-screen flex flex-col justify-between">
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Unified 5-Step Progress */}
        <BookingStepper currentStep={2} packageCode={pkg.code} />

        {/* Sub-Tabs: Menu | Tambahan | Ringkasan */}
        <div className="border-b border-slate-border flex items-center gap-8 text-sm sm:text-base">
          <span className="pb-3 font-semibold text-primary border-b-2 border-primary -mb-px">
            Menu
          </span>
          {!isBundlePackage && (
            <button
              type="button"
              onClick={() => validateAndNavigate('/menu/tambahan')}
              className="pb-3 text-slate-muted hover:text-primary transition-colors cursor-pointer"
            >
              Tambahan
            </button>
          )}
          <button
            type="button"
            onClick={() => validateAndNavigate('/menu/ringkasan')}
            className="pb-3 text-slate-muted hover:text-primary transition-colors cursor-pointer"
          >
            Ringkasan
          </button>
        </div>

        {/* Page Title & Quick Auto-Fill */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-serif text-3xl font-bold text-primary inline-block border-b-2 border-gold-accent pb-1">
              Susun Menu
            </h1>
            <p className="text-sm text-slate-muted">
              {isBundlePackage
                ? 'Pilih varian menu prasmanan dan slot Menu Joglo sesuai jatah paket A/B Anda. Fruit Platter / Ice Cone sudah termasuk otomatis.'
                : 'Pilih menu favorit di tiap kategori untuk paket Anda.'}
            </p>
          </div>

          {unpickedCategories.length > 0 && (
            <button
              type="button"
              onClick={handleAutoFillPopular}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-gold-dark/50 hover:bg-surface-container text-primary text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Sparkles className="w-4 h-4 text-gold-dark" />
              <span>Isi Otomatis Rekomendasi Koki</span>
            </button>
          )}
        </div>

        {/* Fixed Inclusions Strip — High-Contrast Navy & Gold */}
        {fixedInclusions.length > 0 && (
          <div className="w-full bg-gradient-to-r from-navy-dark via-primary to-navy-dark border border-gold-dark/70 rounded-xl px-4 py-3.5 text-xs sm:text-sm text-white shadow-sm flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-accent/20 border border-gold-accent/50 text-gold-light font-bold text-[11px] uppercase tracking-wider shrink-0">
              Sudah Termasuk Otomatis
            </span>
            <span className="text-slate-100 font-semibold leading-relaxed">
              {fixedInclusions.join(' • ')}
            </span>
          </div>
        )}

        {/* 3-COLUMN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 1. LEFT: Vertical Category List (3 cols) */}
          <aside className="lg:col-span-3 space-y-2">
            {selectableComponents.map((comp, idx) => {
              const pickedCount = selections[comp.id]?.length || 0;
              const isActive = idx === activeCompIdx;
              const isUnpicked = pickedCount === 0;

              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    setActiveCompIdx(idx);
                    setSubCategoryFilter('all');
                    setSearchQuery('');
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-primary text-white border-2 border-gold-accent shadow-md'
                      : 'bg-white border-slate-border hover:border-primary hover:bg-primary/5'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-sm truncate ${isActive ? 'font-bold text-white' : 'font-semibold text-primary'}`}>
                      {comp.label}
                    </p>
                    <p className={`text-xs font-sans tabular-nums ${isActive ? 'text-gold-light' : 'text-slate-muted'}`}>
                      {pickedCount} / {comp.selection_count || 1} dipilih
                      {comp.qty_pax ? ` • ${comp.qty_pax} pax` : ''}
                    </p>
                  </div>
                  {isUnpicked && (
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        isActive ? 'bg-gold text-navy-dark' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      Belum dipilih
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* 2. MIDDLE: Search + Sub-category Tabs + Menu Item Cards (6 cols) */}
          <section className="lg:col-span-6 space-y-4">
            {activeComp && (
              <>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Cari menu di ${activeComp.label}...`}
                    className="w-full h-12 pl-10 pr-4 bg-white border border-slate-border rounded-xl text-sm text-primary outline-none focus:border-primary"
                  />
                </div>

                {subCategories.length > 1 && (
                  <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-slate-border rounded-xl">
                    <button
                      type="button"
                      onClick={() => setSubCategoryFilter('all')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        effectiveSubCat === 'all'
                          ? 'bg-primary text-white'
                          : 'text-slate-muted hover:text-primary'
                      }`}
                    >
                      Semua
                    </button>
                    {subCategories.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSubCategoryFilter(sub)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          effectiveSubCat === sub
                            ? 'bg-primary text-white'
                            : 'text-slate-muted hover:text-primary'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-muted">
                    <span className="font-semibold text-primary">
                      {activeComp.label} (Pilih {activeComp.selection_count || 1})
                    </span>
                    <span>{visibleOptions.length} pilihan tersedia</span>
                  </div>

                  {activeComp.label?.toLowerCase().includes('ikan') && (
                    <p className="text-[11px] text-slate-muted italic">
                      * Catatan brosur: Pilihan menu Aneka Ikan menggunakan bahan Ikan Dori / Ikan Kakap (kecuali Bandeng Presto / Fu Yung Hai).
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {visibleOptions.map((opt) => {
                      const pickedList = selections[activeComp.id] || [];
                      const isChecked = pickedList.some((p) => p.id === opt.id);

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(activeComp, opt)}
                          className={`text-left min-h-[58px] p-3.5 rounded-xl flex items-center justify-between gap-3 transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-primary text-white border-2 border-gold-accent shadow-md'
                              : 'bg-white border border-slate-border hover:border-primary hover:bg-primary/5'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className={`text-sm truncate ${isChecked ? 'font-bold text-white' : 'font-medium text-primary'}`}>
                              {opt.name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              {opt.popular && (
                                <span className={`text-[11px] font-semibold ${isChecked ? 'text-gold-light' : 'text-gold-dark'}`}>
                                  Populer
                                </span>
                              )}
                              {subCategories.length > 1 && (
                                <span className={`text-[11px] truncate ${isChecked ? 'text-slate-200' : 'text-slate-muted'}`}>
                                  {opt.category}
                                </span>
                              )}
                            </div>
                          </div>

                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                              isChecked
                                ? 'bg-gold text-navy-dark'
                                : 'border border-slate-300 bg-white'
                            }`}
                          >
                            {isChecked && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </section>

          {/* 3. RIGHT: Sticky Summary Card (3 cols) */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24">
            <div className="bg-white border border-slate-border rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="font-serif text-lg font-bold text-primary">Menu Anda</h2>

              {/* Quantity Adjuster (Locked for fixed Wedding Package bundles) */}
              <div className="p-3 rounded-lg bg-surface-container-low border border-slate-border space-y-1.5">
                {isBundlePackage ? (
                  <>
                    <span className="text-xs font-bold text-primary uppercase block">
                      Paket Bundling Tetap
                    </span>
                    <div className="px-3 py-2 rounded border border-slate-border bg-white font-sans tabular-nums font-bold text-sm text-primary">
                      1 Paket (Rp{Number(pkg.price || 0).toLocaleString('id-ID')})
                    </div>
                  </>
                ) : (
                  <>
                    <label className="text-xs font-bold text-primary uppercase block">
                      Jumlah ({pkg.unit.replace(/^per\s+/i, '')}) • Min. {pkg.min_order}
                    </label>
                    <NumericInput
                      maxLength={5}
                      value={quantity}
                      onChange={handleQuantityChange}
                      className="w-full px-3 py-2 rounded border border-slate-border bg-white font-sans tabular-nums font-bold text-sm text-primary outline-none focus:border-primary"
                    />
                  </>
                )}
              </div>

              <div className="space-y-3 border-t border-b border-slate-border py-4 max-h-72 overflow-y-auto">
                {selectableComponents.map((comp) => {
                  const picked = selections[comp.id] || [];
                  return (
                    <div key={comp.id} className="text-xs">
                      <p className="text-slate-muted">{comp.label}</p>
                      <p className={`font-semibold mt-0.5 ${picked.length > 0 ? 'text-primary' : 'text-amber-800'}`}>
                        {picked.length > 0
                          ? picked.map((p) => p.name).join(', ')
                          : 'Belum dipilih'}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-bold text-primary font-sans tabular-nums">
                  {totalPickedCount} menu dipilih
                </p>
                <p className={unpickedCategories.length > 0 ? 'text-amber-800 font-semibold' : 'text-emerald-700 font-semibold'}>
                  {unpickedCategories.length > 0
                    ? `${unpickedCategories.length} kategori belum dipilih`
                    : 'Semua kategori lengkap'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleNextStep}
                className="w-full h-12 bg-primary hover:bg-navy-dark text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{isBundlePackage ? 'Lanjut ke Ringkasan' : 'Lanjut ke Tambahan'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Sticky Bottom Action Bar on Mobile/Tablet (matches Tambahan & Ringkasan) */}
      <div className="sticky bottom-0 z-30 w-full bg-white border-t border-slate-border shadow-md lg:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] text-slate-muted block">
              {unpickedCategories.length > 0
                ? `${unpickedCategories.length} kategori belum dipilih`
                : 'Semua kategori lengkap'}
            </span>
            <span className="font-sans tabular-nums text-lg font-extrabold text-primary truncate block">
              Rp{packageSubtotal.toLocaleString('id-ID')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleNextStep}
            className="h-11 px-5 rounded-lg bg-primary hover:bg-navy-dark text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <span>{isBundlePackage ? 'Lanjut ke Ringkasan' : 'Lanjut ke Tambahan'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
