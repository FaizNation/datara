import React, { useState } from 'react';
import { Layers, Edit2, Save, CheckCircle2 } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function AdminBundlesPage() {
  const { bundles, updateBundle } = useCatering();
  const [editingId, setEditingId] = useState(null);
  const [tempPrice, setTempPrice] = useState(0);
  const [tempCapacity, setTempCapacity] = useState(0);
  const [success, setSuccess] = useState('');

  const startEdit = (bundle) => {
    setEditingId(bundle.id);
    setTempPrice(bundle.price);
    setTempCapacity(bundle.max_invitations);
  };

  const handleSave = (id) => {
    updateBundle(id, {
      price: Number(tempPrice),
      max_invitations: Number(tempCapacity)
    });
    setEditingId(null);
    setSuccess('Paket bundling berhasil diperbarui!');
    setTimeout(() => setSuccess(''), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Manajemen Paket Bundling All-In
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Sesuai PRD Section 3.4, bundling adalah paket tetap dengan harga katalog. Kustomisasi komponen dinonaktifkan pada MVP.
          </p>
        </div>
      </div>

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {bundles.map((bundle) => {
          const isEditing = editingId === bundle.id;

          return (
            <div
              key={bundle.id}
              className="bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gold-dark bg-gold-soft px-2.5 py-0.5 rounded">
                  {bundle.highlight}
                </span>

                <h3 className="font-serif text-xl font-bold text-primary">
                  {bundle.name}
                </h3>

                <p className="text-xs text-slate-muted leading-relaxed">
                  {bundle.description}
                </p>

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
                        className="w-full p-1.5 mt-1 border rounded font-mono font-bold text-primary text-sm"
                      />
                    ) : (
                      <span className="font-serif text-xl font-bold text-primary font-mono">
                        Rp{bundle.price.toLocaleString('id-ID')}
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
                        className="w-full p-1.5 mt-1 border rounded font-bold text-primary text-sm"
                      />
                    ) : (
                      <span className="font-semibold text-primary">
                        {bundle.max_invitations} Undangan
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 text-xs space-y-1">
                  <p className="font-bold text-primary text-[11px] uppercase">Isi Komponen:</p>
                  <ul className="space-y-1 text-slate-600">
                    {bundle.inclusions.map((inc, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-gold-dark shrink-0 mt-1.5"></span>
                        <span className="text-[11px]">{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                {isEditing ? (
                  <button
                    onClick={() => handleSave(bundle.id)}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Perubahan</span>
                  </button>
                ) : (
                  <button
                    onClick={() => startEdit(bundle)}
                    className="w-full py-2 bg-surface-container hover:bg-surface-container-high text-primary rounded text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-gold-dark" />
                    <span>Ubah Harga & Kapasitas</span>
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
