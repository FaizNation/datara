import React, { useState } from 'react';
import { Plus, Edit2, Trash2, CheckCircle2, DollarSign } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';

export default function AdminMenusPage() {
  const { jogloMenus, updateMenuItem, addMenuItem, deleteMenuItem } = useCatering();

  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Gubokan Tradisional');
  const [price, setPrice] = useState(10000);
  const [description, setDescription] = useState('');

  const resetForm = () => {
    setName('');
    setCategory('Gubokan Tradisional');
    setPrice(10000);
    setDescription('');
    setIsAdding(false);
    setEditingId(null);
  };

  const handleEditClick = (menu) => {
    setEditingId(menu.id);
    setName(menu.name);
    setCategory(menu.category);
    setPrice(menu.price_per_portion);
    setDescription(menu.description);
    setIsAdding(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (editingId) {
      updateMenuItem(editingId, {
        name,
        category,
        price_per_portion: Number(price),
        description
      });
    } else {
      addMenuItem({
        name,
        category,
        price_per_portion: Number(price),
        description,
        image: 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=600&q=80'
      });
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Katalog Menu Gubokan Joglo
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Rentang harga PRD: Rp6.000 – Rp18.000 per porsi. Admin dapat menambah atau mengedit harga gubokan secara bebas.
          </p>
        </div>

        <button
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

      {/* ADD / EDIT FORM MODAL */}
      {(isAdding || editingId) && (
        <div className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4">
          <h3 className="font-serif text-lg font-bold text-primary border-b pb-2">
            {editingId ? 'Edit Menu Gubokan' : 'Tambah Menu Gubokan Baru'}
          </h3>

          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-primary">Nama Menu *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Zuppa Soup Creamy"
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Kategori Gubokan *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary text-xs"
              >
                <option value="Gubokan Tradisional">Gubokan Tradisional</option>
                <option value="Live Carving Station">Live Carving Station</option>
                <option value="Western Corner">Western Corner</option>
                <option value="Gubokan Kuah">Gubokan Kuah</option>
                <option value="Dessert & Minuman">Dessert & Minuman</option>
                <option value="Oriental Corner">Oriental Corner</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Harga Satuan Per Porsi (Rp) *</label>
              <input
                type="number"
                min="5000"
                max="50000"
                step="500"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full p-2 rounded border border-slate-border font-bold text-primary outline-none focus:border-primary text-xs"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-primary">Deskripsi Masakan</label>
              <textarea
                rows="2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Penjelasan bahan baku, rasa, dan penyajian..."
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary text-xs"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 rounded border border-slate-border hover:bg-slate-50 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-primary hover:bg-navy-dark text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Menu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MENUS TABLE */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
            <tr>
              <th className="py-3 px-4">Nama Menu</th>
              <th className="py-3 px-4">Kategori</th>
              <th className="py-3 px-4">Harga / Porsi</th>
              <th className="py-3 px-4">Deskripsi</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {jogloMenus.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-primary">{item.name}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                    {item.category}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono font-bold text-primary">
                  Rp{item.price_per_portion.toLocaleString('id-ID')}
                </td>
                <td className="py-3 px-4 text-slate-muted max-w-xs truncate">{item.description}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    onClick={() => handleEditClick(item)}
                    className="p-1 hover:text-primary rounded text-slate-500"
                    title="Edit Menu"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Hapus menu ${item.name}?`)) {
                        deleteMenuItem(item.id);
                      }
                    }}
                    className="p-1 hover:text-rose-600 rounded text-slate-400"
                    title="Hapus Menu"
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
  );
}
