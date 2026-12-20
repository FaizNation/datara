import React, { useEffect } from 'react';
import { Check, X, AlertTriangle } from 'lucide-react';

/**
 * Centered Feedback Modal Popup with explicit Checkmark (success) or Cross (error) icon.
 */
export default function FeedbackModal({
  open,
  type = 'success', // 'success' | 'error'
  title,
  message,
  confirmLabel,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isSuccess = type === 'success';
  const isWarning = type === 'warning';
  const resolvedTitle = title || (isSuccess ? 'Berhasil' : isWarning ? 'Perhatian' : 'Terjadi Kesalahan');
  const resolvedLabel = confirmLabel || (isSuccess || isWarning ? 'Mengerti' : 'Tutup & Perbaiki');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-border rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 text-center space-y-5 relative animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Top-right close icon */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Big Checkmark, Warning Triangle, or Cross Icon Circle */}
        <div
          className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ring-8 ${
            isSuccess
              ? 'bg-emerald-100 text-emerald-700 ring-emerald-50'
              : isWarning
                ? 'bg-amber-100 text-amber-600 ring-amber-50'
                : 'bg-rose-100 text-rose-700 ring-rose-50'
          }`}
        >
          {isSuccess ? (
            <Check className="w-9 h-9 stroke-[2.75]" />
          ) : isWarning ? (
            <AlertTriangle className="w-8 h-8 stroke-[2.5]" />
          ) : (
            <X className="w-9 h-9 stroke-[2.75]" />
          )}
        </div>

        {/* Title & Explanation */}
        <div className="space-y-2">
          <h3
            id="feedback-modal-title"
            className={`font-serif text-xl sm:text-2xl font-bold ${
              isSuccess ? 'text-primary' : isWarning ? 'text-amber-900' : 'text-rose-900'
            }`}
          >
            {resolvedTitle}
          </h3>
          {message && (
            <p className="font-sans text-sm text-on-surface-variant leading-relaxed">
              {message}
            </p>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-1">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className={`w-full py-3 px-5 rounded-lg font-semibold text-sm shadow-sm transition-colors cursor-pointer ${
              isSuccess
                ? 'bg-primary hover:bg-navy-dark text-white'
                : isWarning
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-rose-700 hover:bg-rose-800 text-white'
            }`}
          >
            {resolvedLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
