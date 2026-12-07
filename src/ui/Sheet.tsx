import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon.tsx';

/** A slip of paper over the page: a native modal dialog, so focus and Escape are handled by the browser. */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  // A sheet removed while open must still close, or the browser never hands focus back.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && (
        <div className="sheet__body">
          <header className="sheet__head">
            <h2>{title}</h2>
            <button type="button" className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
          </header>
          <div className="sheet__content">{children}</div>
          {footer && <footer className="sheet__foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
