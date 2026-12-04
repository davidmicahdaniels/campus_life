import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, XCircle, X, AlertTriangle } from 'lucide-react';

const ToastContext = createContext(null);
const ICONS = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };
const TONES = { success: 'text-ok', error: 'text-bad', info: 'text-info', warning: 'text-warn' };

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const id = useRef(0);
  const dismiss = useCallback((i) => setItems((x) => x.filter((t) => t.id !== i)), []);
  const push = useCallback((type, message, opts = {}) => {
    const tid = ++id.current;
    setItems((x) => [...x.slice(-3), { id: tid, type, message, title: opts.title, action: opts.action }]);
    setTimeout(() => dismiss(tid), opts.duration ?? 4500);
  }, [dismiss]);
  const api = useMemo(() => ({
    success: (m, o) => push('success', m, o), error: (m, o) => push('error', m, o), info: (m, o) => push('info', m, o), warning: (m, o) => push('warning', m, o),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-3 sm:bottom-6 sm:left-auto sm:right-6 sm:items-end" role="status" aria-live="polite">
        {items.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div key={t.id} className="pop-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md border border-line bg-surface p-3.5 shadow-pop">
              <Icon size={20} className={`mt-0.5 shrink-0 ${TONES[t.type]}`} />
              <div className="min-w-0 flex-1 text-sm">
                {t.title && <p className="font-semibold">{t.title}</p>}
                <p className="text-muted">{t.message}</p>
                {t.action && <button onClick={() => { t.action.onClick(); dismiss(t.id); }} className="mt-1 text-xs font-semibold text-brand hover:underline">{t.action.label}</button>}
              </div>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-subtle hover:text-fg"><X size={16} /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
