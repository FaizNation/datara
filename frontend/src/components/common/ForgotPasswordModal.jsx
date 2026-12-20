import React, { useState } from 'react';
import { X, Mail, Send, AlertCircle } from 'lucide-react';
import { requestPasswordReset } from '../../services/cateringApi';
import { getApiErrorMessage } from '../../services/api';
import { useCatering } from '../../context/CateringContext';

export default function ForgotPasswordModal({ open, onClose, defaultEmail = '', title = 'Lupa Kata Sandi' }) {
  const { showFeedback } = useCatering();
  const [email, setEmail] = useState(defaultEmail);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrorMsg('Silakan masukkan alamat email yang valid.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email.trim());
      onClose?.();
      showFeedback({
        type: 'success',
        title: 'Permintaan Reset Kata Sandi Terkirim',
        message:
          res?.message ||
          'Jika email terdaftar, tautan reset kata sandi telah dikirimkan ke email Anda (atau tercatat di log server development).',
      });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Gagal mengirim permintaan reset kata sandi.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-slate-border shadow-2xl max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 bg-primary text-white flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs sm:text-sm text-slate-muted leading-relaxed">
            Masukkan alamat email yang terdaftar pada akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi.
          </p>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-primary uppercase">Email Terdaftar *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-muted absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-border text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-border text-xs font-semibold text-primary hover:bg-surface-container cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-navy-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5 text-gold-accent" />
              <span>{submitting ? 'Mengirim...' : 'Kirim Tautan Reset'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
