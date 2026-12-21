'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: { Icon: CheckCircle2, color: 'var(--hd-success)' },
  error: { Icon: AlertTriangle, color: 'var(--hd-danger)' },
  info: { Icon: Info, color: 'var(--hd-info)' },
};

/**
 * Wrap the app once. Anything below can call `useToast()` to show a short
 * message instead of a browser alert().
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    (message, tone = 'info') => {
      const id = nextId.current++;
      setToasts((current) => [...current.slice(-3), { id, message, tone }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), tone === 'error' ? 8000 : 5000)
      );
      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    const active = timers.current;
    return () => active.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo(
    () => ({
      show,
      success: (message) => show(message, 'success'),
      error: (message) => show(message, 'error'),
      info: (message) => show(message, 'info'),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="hd-toast-region" aria-live="polite">
        {toasts.map((item) => {
          const { Icon, color } = ICONS[item.tone] || ICONS.info;
          return (
            <div
              key={item.id}
              className={`hd-toast hd-toast-${item.tone}`}
              role={item.tone === 'error' ? 'alert' : 'status'}
            >
              <Icon size={18} color={color} aria-hidden="true" style={{ marginTop: 1, flex: '0 0 auto' }} />
              <span className="hd-toast-text">{item.message}</span>
              <button
                type="button"
                className="hd-toast-close"
                aria-label="Dismiss message"
                onClick={() => dismiss(item.id)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Fail soft so a component never crashes just because the provider is missing.
    return { show() {}, success() {}, error() {}, info() {} };
  }
  return context;
}
