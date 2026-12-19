import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Save,
  X,
  Shield,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import {
  fetchAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
} from '../../services/adminApi';
import { getApiErrorMessage } from '../../services/api';

const PAGE_SIZE = 10;

export default function AdminUsersPage() {
  const { adminUser, showFeedback, confirmAction } = useCatering();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Filters, search, pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Form state (create / edit)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [isActive, setIsActive] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminUsers({ limit: 100 });
      setUsers(Array.isArray(res.users) ? res.users : []);
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Memuat Daftar User',
        message: getApiErrorMessage(err, 'Tidak dapat memuat data pengguna dari backend.'),
      });
    } finally {
      setLoading(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const resetForm = () => {
    setIsFormOpen(false);
    setEditingUser(null);
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setRole('customer');
    setIsActive(true);
  };

  const openCreateForm = () => {
    resetForm();
    setIsFormOpen(true);
  };

  const openEditForm = (u) => {
    setEditingUser(u);
    setName(u.name || '');
    setEmail(u.email || '');
    setPhone(u.phone || '');
    setPassword('');
    setRole(u.role || 'customer');
    setIsActive(u.is_active !== false);
    setIsFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showFeedback({
        type: 'error',
        title: 'Nama Tidak Valid',
        message: 'Nama lengkap minimal 2 karakter.',
      });
      return;
    }
    if (!email.trim().includes('@')) {
      showFeedback({
        type: 'error',
        title: 'Email Tidak Valid',
        message: 'Masukkan alamat email yang valid.',
      });
      return;
    }
    if (!editingUser && password.length < 6) {
      showFeedback({
        type: 'error',
        title: 'Password Terlalu Pendek',
        message: 'Password wajib diisi minimal 6 karakter untuk user baru.',
      });
      return;
    }
    if (editingUser && password && password.length < 6) {
      showFeedback({
        type: 'error',
        title: 'Password Terlalu Pendek',
        message: 'Jika ingin mengubah password, minimal 6 karakter.',
      });
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const payload = {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          role,
          is_active: Boolean(isActive),
        };
        if (password) payload.password = password;
        await updateAdminUser(editingUser.id, payload);
        showFeedback({
          type: 'success',
          title: 'Data User Diperbarui',
          message: `Akun ${name.trim()} berhasil diperbarui.`,
        });
      } else {
        await createAdminUser({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
          role,
          is_active: Boolean(isActive),
        });
        showFeedback({
          type: 'success',
          title: 'User Baru Ditambahkan',
          message: `Akun ${name.trim()} (${role}) berhasil dibuat.`,
        });
      }
      resetForm();
      await loadUsers();
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menyimpan User',
        message: getApiErrorMessage(err, 'Gagal menyimpan data user.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (u) => {
    const ok = await confirmAction({
      title: 'Nonaktifkan User',
      message: `Akun "${u.name}" (${u.email}) akan dinonaktifkan (soft delete) agar tidak bisa login lagi, namun riwayat booking tetap aman. Lanjutkan?`,
      confirmLabel: 'Ya, Nonaktifkan',
    });
    if (!ok) return;

    try {
      await deleteAdminUser(u.id);
      showFeedback({
        type: 'success',
        title: 'User Dinonaktifkan',
        message: `Akun ${u.name} telah dinonaktifkan.`,
      });
      await loadUsers();
    } catch (err) {
      showFeedback({
        type: 'error',
        title: 'Gagal Menonaktifkan User',
        message: getApiErrorMessage(err, 'Gagal menonaktifkan user.'),
      });
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && u.is_active === false) return false;
      if (statusFilter === 'inactive' && u.is_active !== false) return false;
      if (q) {
        const hay = `${u.name || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Manajemen Akun &amp; User
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
            Kelola akun pelanggan dan admin yang terdaftar di sistem (CRUD /api/admin/users).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-border bg-white hover:bg-surface-container text-xs font-semibold text-primary cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-gold-accent" />
            <span>Tambah User Baru</span>
          </button>
        </div>
      </div>

      {/* Create / Edit Form */}
      {isFormOpen && (
        <div className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-border pb-3">
            <h2 className="font-serif text-lg font-bold text-primary">
              {editingUser ? `Edit User: ${editingUser.name}` : 'Tambah User Baru'}
            </h2>
            <button
              type="button"
              onClick={resetForm}
              className="text-slate-muted hover:text-primary cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form noValidate onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-primary">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Nomor WhatsApp / Telepon</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">
                {editingUser ? 'Password Baru (opsional)' : 'Password *'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editingUser ? 'Kosongkan jika tidak ingin ubah' : 'Minimal 6 karakter'}
                className="w-full p-2.5 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Role Akun</label>
              <select
                value={role}
                disabled={editingUser && editingUser.id === adminUser?.id}
                onChange={(e) => setRole(e.target.value)}
                className="w-full p-2.5 rounded border border-slate-border bg-white outline-none focus:border-primary disabled:bg-slate-100"
              >
                <option value="customer">Customer (Pelanggan)</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-5">
              <input
                id="userActiveToggle"
                type="checkbox"
                checked={isActive}
                disabled={editingUser && editingUser.id === adminUser?.id}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-primary cursor-pointer"
              />
              <label htmlFor="userActiveToggle" className="font-semibold text-primary cursor-pointer">
                Akun Aktif (dapat login)
              </label>
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-border">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-lg border border-slate-border text-xs font-semibold text-slate-muted hover:text-primary cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-navy-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5 text-gold-accent" />
                <span>{saving ? 'Menyimpan...' : editingUser ? 'Simpan Perubahan' : 'Buat User'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari nama, email, atau nomor HP..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-border text-xs outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-slate-border bg-white text-xs font-semibold text-primary outline-none focus:border-primary"
          >
            <option value="all">Semua Role</option>
            <option value="customer">Customer</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-slate-border bg-white text-xs font-semibold text-primary outline-none focus:border-primary"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-surface-container-low border-b border-slate-border text-[11px] uppercase tracking-wider text-slate-muted">
                <th className="py-3.5 px-4 font-bold">Nama</th>
                <th className="py-3.5 px-4 font-bold">Email &amp; Telepon</th>
                <th className="py-3.5 px-4 font-bold">Role</th>
                <th className="py-3.5 px-4 font-bold">Status</th>
                <th className="py-3.5 px-4 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-muted">
                    Memuat data user...
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-muted">
                    Tidak ada user yang sesuai filter.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const isSelf = u.id === adminUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-surface-container-low/60">
                      <td className="py-3.5 px-4 font-semibold text-primary">
                        <div className="flex items-center gap-2">
                          <span>{u.name}</span>
                          {isSelf && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                              Akun Anda
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-primary font-medium">{u.email}</p>
                        <p className="text-[11px] text-slate-muted">{u.phone || '—'}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        {u.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary text-gold-light text-[11px] font-bold">
                            <Shield className="w-3 h-3" />
                            <span>Admin</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-primary text-[11px] font-semibold">
                            <UserCheck className="w-3 h-3" />
                            <span>Customer</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {u.is_active !== false ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                            Aktif
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]">
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-border hover:border-primary text-primary font-semibold cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3 text-gold-dark" />
                            <span>Edit</span>
                          </button>
                          {!isSelf && u.is_active !== false && (
                            <button
                              type="button"
                              onClick={() => handleDeactivate(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Nonaktifkan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 bg-surface-container-low border-t border-slate-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-muted">
          <span>
            Menampilkan <strong>{paginatedUsers.length}</strong> dari{' '}
            <strong>{filteredUsers.length}</strong> user (Halaman {safePage} dari {totalPages})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-border bg-white text-primary font-semibold disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-border bg-white text-primary font-semibold disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
