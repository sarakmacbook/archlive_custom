"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useStore } from "@/lib/store";

export function Toasts() {
  const { toasts, dismissToast } = useStore();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => {
        const Icon = t.variant === "error" ? AlertTriangle : t.variant === "info" ? Info : CheckCircle2;
        const tone =
          t.variant === "error"
            ? "text-rose border-rose/25"
            : t.variant === "info"
              ? "text-cyan border-cyan/25"
              : "text-teal border-teal/25";
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex animate-rise items-start gap-3 rounded-xl border bg-panel/95 px-3.5 py-3 backdrop-blur-md ${tone}`}
            style={{ boxShadow: "0 24px 60px -24px rgba(0,0,0,.9)" }}
          >
            <Icon size={16} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-fg">{t.title}</p>
              {t.description && <p className="mt-0.5 text-[11.5px] leading-relaxed text-fg-muted">{t.description}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="btn btn-ghost h-6 w-6 shrink-0 p-0 text-fg-dim hover:text-fg"
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
