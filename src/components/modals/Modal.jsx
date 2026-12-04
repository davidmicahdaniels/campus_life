import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle } from 'lucide-react';
import Button from '../common/Button';
import { clsx } from '../../utils/format';

const W = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' };

function useLock(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [open, onClose]);
}

/** Dialog on desktop, bottom sheet on phones. */
export function Modal({ open, onClose, title, description, size = 'md', children, footer, dismissible = true }) {
  const ref = useRef(null);
  useLock(open, dismissible ? onClose : undefined);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={dismissible ? onClose : undefined} />
      <div ref={ref} tabIndex={-1} className={clsx('pop-in relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-pop outline-none sm:rounded-3xl', W[size])}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0"><h2 className="text-lg font-bold">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
          {dismissible && <button onClick={onClose} aria-label="Close" className="-mr-1 rounded-lg p-1.5 text-subtle hover:bg-surface-2 hover:text-fg"><X size={20} /></button>}
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-2 border-t border-line bg-surface-2/50 px-5 py-3 sm:flex-row sm:justify-end safe-b">{footer}</div>}
      </div>
    </div>, document.body);
}

/** Slide-over panel (right on desktop, full on phones). */
export function Drawer({ open, onClose, title, children, width = 'sm:max-w-lg', footer }) {
  useLock(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <div className={clsx('slide-in-r relative flex h-full w-full flex-col border-l border-line bg-surface shadow-pop', width)}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="text-lg font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-subtle hover:bg-surface-2"><X size={20} /></button></div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3 safe-b">{footer}</div>}
      </div>
    </div>, document.body);
}

/* Promise-based confirm: const ok = await confirm({ title, message, danger }) */
const ConfirmCtx = createContext(null);
export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve })), []);
  const close = (v) => { state.resolve(v); setState(null); };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal open={!!state} onClose={() => close(false)} size="sm" title={state?.title || 'Are you sure?'}
        footer={<><Button variant="secondary" onClick={() => close(false)}>{state?.cancelLabel || 'Cancel'}</Button><Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{state?.confirmLabel || 'Confirm'}</Button></>}>
        <div className="flex gap-3">
          {state?.danger && <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bad-soft text-bad"><AlertTriangle size={20} /></span>}
          <p className="text-sm text-muted">{state?.message}</p>
        </div>
      </Modal>
    </ConfirmCtx.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmCtx);
