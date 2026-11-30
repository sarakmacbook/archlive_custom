"use client";

import { Activity, Car, Mic, PawPrint, ShieldAlert, UserRound } from "lucide-react";
import type { Camera, CameraEvent } from "@/lib/types";
import { duration, eventLabel, timeAgo } from "@/lib/format";
import { Pill, type Tone } from "./ui/primitives";

export const EVENT_ICON = {
  person: UserRound,
  vehicle: Car,
  motion: Activity,
  audio: Mic,
  pet: PawPrint,
  system: ShieldAlert,
} as const;

export function severityTone(severity: CameraEvent["severity"]): Tone {
  return severity === "high" ? "rose" : severity === "medium" ? "amber" : "cyan";
}

export function EventItem({
  event,
  camera,
  compact = false,
  onClick,
}: {
  event: CameraEvent;
  camera?: Camera;
  compact?: boolean;
  onClick?: () => void;
}) {
  const Icon = EVENT_ICON[event.type];
  const tone = severityTone(event.severity);
  const dot =
    tone === "rose" ? "bg-rose/12 text-rose" : tone === "amber" ? "bg-amber/12 text-amber" : "bg-cyan/12 text-cyan";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-white/[0.035] ${
        !event.viewed ? "bg-teal/[0.03]" : ""
      }`}
    >
      <span className="relative shrink-0 overflow-hidden rounded-lg border border-line/60">
        <img src={event.thumb} alt="" className="h-9 w-14 object-cover opacity-90" loading="lazy" />
        {!event.viewed && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-teal" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={`grid h-4 w-4 place-items-center rounded ${dot}`}>
            <Icon size={10} />
          </span>
          <span className="truncate text-[12px] font-medium text-fg">{eventLabel(event.type)}</span>
          {!compact && event.confidence ? (
            <span className="shrink-0 text-[10px] text-fg-dim">{event.confidence}%</span>
          ) : null}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-fg-dim">
          <span className="truncate">{camera?.name ?? "Camera"}</span>
          <span>·</span>
          <span className="shrink-0">{timeAgo(event.at)}</span>
          {event.clipSeconds ? (
            <>
              <span>·</span>
              <span className="shrink-0 font-mono">{duration(event.clipSeconds)}</span>
            </>
          ) : null}
        </span>
      </span>
      {!compact && <Pill tone={tone}>{event.severity}</Pill>}
    </button>
  );
}
