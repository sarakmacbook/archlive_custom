"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

function useLockAndEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useLockAndEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`surface relative my-auto w-full ${width} animate-rise overflow-hidden rounded-2xl bg-panel`}
        style={{ boxShadow: "0 40px 120px -30px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.04)" }}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
            <div>
              {title && <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-fg">{title}</h2>}
              {description && <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">{description}</p>}
            </div>
            <button onClick={onClose} className="btn btn-ghost h-8 w-8 shrink-0 p-0" aria-label="Close dialog">
              <X size={16} />
            </button>
          </div>
        )}
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-line/70 bg-bg-soft/40 px-5 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useLockAndEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex h-full w-full max-w-[440px] animate-rise flex-col border-l border-line bg-panel"
        style={{ animationDuration: ".26s" }}
      >
        <header className="flex items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] text-fg-muted">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="btn btn-ghost h-8 w-8 p-0" aria-label="Close panel">
            <X size={16} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-line/70 bg-bg-soft/40 px-5 py-3.5">{footer}</div>}
      </aside>
    </div>
  );
}
