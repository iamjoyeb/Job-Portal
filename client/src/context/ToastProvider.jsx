import { useCallback, useMemo, useRef, useState } from 'react';
import ToastContext from './toast-context.js';
import { ToastRegion } from '../components/ui/Toast.jsx';

const MAX_VISIBLE_TOASTS = 4;
const SUCCESS_DURATION_MS = 5000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(({ title, description, variant = 'info', duration }) => {
    nextId.current += 1;
    const id = `toast-${nextId.current}`;
    const resolvedDuration =
      duration === undefined ? (variant === 'error' ? null : SUCCESS_DURATION_MS) : duration;

    const toast = {
      id,
      title,
      description,
      variant,
      duration: resolvedDuration,
    };

    setToasts((current) => [...current.slice(-(MAX_VISIBLE_TOASTS - 1)), toast]);
    return id;
  }, []);

  const value = useMemo(() => ({ addToast, dismissToast }), [addToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}
