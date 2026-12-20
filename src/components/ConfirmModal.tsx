import React, { useEffect } from 'react';
import { AlertTriangle, X, Loader2 } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: React.ReactNode;
  icon?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary' | 'success';
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  icon,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const confirmButtonClass =
    variant === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : variant === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
      : 'bg-[#fffe42] hover:bg-yellow-300 text-[#142e53]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0d1c31] shadow-2xl text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 overflow-hidden transform transition-all"
      >
        {/* Header */}
        <div className="p-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1c31]">
          <div className="flex items-center gap-3 min-w-0">
            {icon ? (
              icon
            ) : (
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black flex-shrink-0 ${
                  variant === 'danger'
                    ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-400/30'
                    : variant === 'success'
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-[#fffe42] text-[#142e53]'
                }`}
              >
                <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
              </div>
            )}
            <h3
              id="confirm-modal-title"
              className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            aria-label="Fechar confirmação"
            className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 transition disabled:opacity-40 flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            {description}
          </div>

          {/* Actions (área mínima de toque de 44px) */}
          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={onCancel}
              className="flex-1 min-h-[44px] py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#07101d] text-slate-900 dark:text-white font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={onConfirm}
              className={`flex-1 min-h-[44px] py-3 rounded-2xl font-black text-sm shadow-md flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 ${confirmButtonClass}`}
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isLoading ? 'Processando...' : confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
