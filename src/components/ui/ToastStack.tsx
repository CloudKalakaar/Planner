import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { Modal } from './Modal';

export const ToastStack: React.FC = () => {
  const { toasts, pendingAccountSwitch, confirmAccountSwitch, state } = usePlanner();

  return (
    <>
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl px-4 py-3 shadow-lg border backdrop-blur-xl text-xs font-medium flex items-center gap-2.5 animate-rise ${
              t.kind === 'success'
                ? 'bg-emerald-950/90 text-emerald-50 border-emerald-500/40'
                : t.kind === 'warning'
                ? 'bg-amber-950/90 text-amber-50 border-amber-500/40'
                : t.kind === 'error'
                ? 'bg-rose-950/90 text-rose-50 border-rose-500/40'
                : 'bg-slate-900/90 text-white border-white/15'
            }`}
          >
            {t.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            ) : t.kind === 'error' || t.kind === 'warning' ? (
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-sky-300 shrink-0" />
            )}
            <span className="leading-snug">{t.message}</span>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(pendingAccountSwitch)}
        onClose={() => confirmAccountSwitch(false)}
        title="Switch Google account?"
      >
        {pendingAccountSwitch && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              This planner is locked to{' '}
              <strong>{state.gdrive.lockedEmail}</strong>, but you signed in as{' '}
              <strong>{pendingAccountSwitch.email}</strong>. Do you want to switch sync to{' '}
              <strong>{pendingAccountSwitch.email}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => confirmAccountSwitch(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
              >
                Keep existing
              </button>
              <button
                type="button"
                onClick={() => confirmAccountSwitch(true)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-900 text-white cursor-pointer"
              >
                Switch account
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
