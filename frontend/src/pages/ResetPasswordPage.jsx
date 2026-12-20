import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { confirmPasswordReset } from '../services/cateringApi';
import { getApiErrorMessage } from '../services/api';
import { useCatering } from '../context/CateringContext';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showFeedback } = useCatering();

  const token = (searchParams.get('token') || '').trim();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!token || token.length < 20) {
      setErrorMsg('Token reset kata sandi tidak valid atau sudah kedaluwarsa.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      await confirmPasswordReset({ token, new_password: newPassword });
      setDone(true);
      showFeedback({
        type: 'success',
        title: 'Kata Sandi Berhasil Diperbarui',
        message: 'Silakan masuk menggunakan kata sandi baru Anda.',
      });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Gagal memperbarui kata sandi. Token mungkin sudah kedaluwarsa.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-container-low flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-border shadow-lg p-7 sm:p-8 space-y-6">
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-gold-dark"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Halaman Masuk</span>
        </Link>

        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
            Atur Ulang Kata Sandi
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Buat kata sandi baru untuk akun Reza Catering Anda.
          </p>
        </div>

        {done ? (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="text-sm font-semibold text-emerald-900">
              Kata sandi berhasil diperbarui!
            </p>
            <button
              type="button"
              onClick={() => navigate('/my-bookings')}
              className="w-full py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-navy-dark cursor-pointer"
            >
              Masuk Sekarang
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-primary uppercase">Kata Sandi Baru *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-muted absolute left-3 top-3" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-primary cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-primary uppercase">Konfirmasi Kata Sandi *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-muted absolute left-3 top-3" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-primary hover:bg-navy-dark text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
