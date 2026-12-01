import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

const STEPS = [
  { step: 1, label: 'Kebutuhan Acara', to: '/recommendation' },
  { step: 2, label: 'Pilih Konfigurasi', to: '/recommendation/results' },
  { step: 3, label: 'Pilih Tanggal', to: '/calendar' },
  { step: 4, label: 'Checkout & DP', to: '/booking' },
];

export default function BookingStepper({ currentStep = 1 }) {
  return (
    <nav aria-label="Tahapan Pemesanan" className="w-full max-w-4xl mx-auto">
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 bg-white border border-slate-border rounded-xl p-3 sm:p-4 shadow-sm">
        {STEPS.map((item) => {
          const isCompleted = item.step < currentStep;
          const isActive = item.step === currentStep;
          const isClickable = item.step <= currentStep;

          const content = (
            <div
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : isCompleted
                  ? 'bg-surface-container text-primary hover:bg-surface-container-high'
                  : 'text-slate-muted opacity-70'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-gold text-navy-dark'
                    : isCompleted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-surface-container-high text-slate-muted'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.step}
              </span>
              <span className="text-xs sm:text-sm font-semibold truncate">
                {item.label}
              </span>
            </div>
          );

          return (
            <li key={item.step}>
              {isClickable ? (
                <Link to={item.to} state={{ fromFlow: true }} className="block">
                  {content}
                </Link>
              ) : (
                content
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
