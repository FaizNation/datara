import React, { useState } from 'react';
import { DollarSign, Save, CheckCircle2, Edit2, AlertCircle } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function AdminServicesPage() {
  const { services, updateServicePrice } = useCatering();
  const [editingId, setEditingId] = useState(null);
  const [tempPrice, setTempPrice] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const startEdit = (service) => {
    setEditingId(service.id);
    setTempPrice(service.price_per_portion);
  };

  const handleSave = (id) => {
    if (Number(tempPrice) <= 0) return;
    updateServicePrice(id, Number(tempPrice));
    setEditingId(null);
    setSuccessMessage('Harga layanan berhasil diperbarui secara dinamis!');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Manajemen Layanan & Dynamic Pricing
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Perubahan harga di sini akan langsung mempengaruhi kalkulasi porsi pada form rekomendasi tamu secara real-time.
          </p>
        </div>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {services.map((s) => {
          const isEditing = editingId === s.id;

          return (
            <div
              key={s.id}
              className="bg-white border border-slate-border rounded-xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-dark bg-gold-soft px-2.5 py-0.5 rounded">
                    {s.badge}
                  </span>
                  <h3 className="font-serif text-xl font-bold text-primary mt-1">
                    {s.name}
                  </h3>
                </div>
                <span className="text-xs text-slate-muted">Min {s.min_portions} Porsi</span>
              </div>

              <p className="text-xs text-slate-muted leading-relaxed">
                {s.description}
              </p>

              {/* Price Editor Box */}
              <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-muted block">Harga Satuan Terkini:</span>
                  {isEditing ? (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm font-bold text-primary">Rp</span>
                      <input
                        type="number"
                        min="10000"
                        step="1000"
                        value={tempPrice}
                        onChange={(e) => setTempPrice(e.target.value)}
                        className="w-32 px-2 py-1 rounded border border-slate-border font-bold text-primary text-sm outline-none focus:border-primary"
                        autoFocus
                      />
                    </div>
                  ) : (
                    <span className="font-serif text-2xl font-extrabold text-primary font-sans">
                      Rp{s.price_per_portion.toLocaleString('id-ID')}
                      <span className="text-xs font-normal text-slate-muted"> / porsi</span>
                    </span>
                  )}
                </div>

                <div>
                  {isEditing ? (
                    <button
                      onClick={() => handleSave(s.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => startEdit(s)}
                      className="px-3 py-1.5 bg-white border border-slate-border hover:bg-surface-container text-primary rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-gold-dark" />
                      <span>Ubah Harga</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Inclusions */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                <p className="font-bold text-primary text-[11px] uppercase">Daftar Menu:</p>
                <div className="flex flex-wrap gap-1.5">
                  {s.menu_inclusions.map((m, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
