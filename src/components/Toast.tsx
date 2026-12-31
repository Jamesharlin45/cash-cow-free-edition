import { useEffect } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(onDismiss, 3200);
    return () => window.clearTimeout(id);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div className="toast-banner" role="status" aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {toast.type === 'success' ? (
          <CheckCircle2 size={16} color="#34d399" />
        ) : (
          <Info size={16} color="#f5c400" />
        )}
        <span className="toast-text">{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', padding: 2 }}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  );
}
