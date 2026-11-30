"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Home, Minus, Plus } from "lucide-react";
import type { BridgeCommand } from "@/lib/archlive";

export function PTZPad({
  onCommand,
  disabled = false,
}: {
  onCommand: (command: BridgeCommand) => void;
  disabled?: boolean;
}) {
  const dirBtn =
    "grid h-10 w-10 place-items-center rounded-lg border border-line/70 bg-panel-2/80 text-fg-muted transition hover:border-teal/40 hover:bg-teal/10 hover:text-teal active:scale-95 disabled:opacity-30";

  return (
    <div className="space-y-3">
      <div className="mx-auto grid w-[136px] grid-cols-3 gap-1.5">
        <span />
        <button className={dirBtn} disabled={disabled} onClick={() => onCommand({ action: "ptz", direction: "up" })} aria-label="Tilt up">
          <ChevronUp size={16} />
        </button>
        <span />
        <button className={dirBtn} disabled={disabled} onClick={() => onCommand({ action: "ptz", direction: "left" })} aria-label="Pan left">
          <ChevronLeft size={16} />
        </button>
        <button
          className="grid h-10 w-10 place-items-center rounded-lg border border-teal/30 bg-teal/[0.08] text-teal transition hover:bg-teal/[0.16] disabled:opacity-30"
          disabled={disabled}
          onClick={() => onCommand({ action: "ptz", direction: "stop" })}
          aria-label="Recenter"
        >
          <Home size={14} />
        </button>
        <button className={dirBtn} disabled={disabled} onClick={() => onCommand({ action: "ptz", direction: "right" })} aria-label="Pan right">
          <ChevronRight size={16} />
        </button>
        <span />
        <button className={dirBtn} disabled={disabled} onClick={() => onCommand({ action: "ptz", direction: "down" })} aria-label="Tilt down">
          <ChevronDown size={16} />
        </button>
        <span />
      </div>

      <div className="flex items-center justify-center gap-1.5">
        <button
          className="flex h-8 items-center gap-1 rounded-lg border border-line/70 bg-panel-2/80 px-2.5 text-[11.5px] text-fg-muted transition hover:border-teal/40 hover:text-teal disabled:opacity-30"
          disabled={disabled}
          onClick={() => onCommand({ action: "zoom", direction: "out" })}
        >
          <Minus size={12} /> Zoom
        </button>
        <button
          className="flex h-8 items-center gap-1 rounded-lg border border-line/70 bg-panel-2/80 px-2.5 text-[11.5px] text-fg-muted transition hover:border-teal/40 hover:text-teal disabled:opacity-30"
          disabled={disabled}
          onClick={() => onCommand({ action: "zoom", direction: "in" })}
        >
          <Plus size={12} /> Zoom
        </button>
      </div>

      <div>
        <p className="label mb-1.5 text-center">Presets</p>
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((slot) => (
            <button
              key={slot}
              disabled={disabled}
              onClick={() => onCommand({ action: "preset", slot })}
              className="h-8 rounded-lg border border-line/60 bg-bg-soft/60 font-mono text-[11px] text-fg-muted transition hover:border-teal/40 hover:text-teal disabled:opacity-30"
            >
              {String(slot).padStart(2, "0")}
            </button>
          ))}
        </div>
      </div>
      {disabled && <p className="text-center text-[10.5px] text-fg-dim">PTZ unavailable for this camera.</p>}
    </div>
  );
}
