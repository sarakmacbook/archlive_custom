"use client";

import Link from "next/link";
import { Aperture, Signal, SignalLow, VideoOff } from "lucide-react";
import type { Camera } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { LiveStamp } from "./LiveStamp";
import { StatusDot } from "./ui/primitives";

export function CameraTile({
  camera,
  showFooter = true,
  className = "",
  stamp = true,
  onSelect,
}: {
  camera: Camera;
  showFooter?: boolean;
  className?: string;
  stamp?: boolean;
  onSelect?: () => void;
}) {
  const offline = camera.status === "offline";
  const degraded = camera.status === "warning";
  const wrapClass = `group relative block w-full overflow-hidden rounded-xl border border-line/70 bg-panel text-left transition-all duration-300 hover:border-teal/35 ${className}`;
  const wrapStyle = { boxShadow: "0 1px 0 rgba(255,255,255,.04) inset, 0 24px 50px -34px rgba(0,0,0,.95)" };

  const body = (
      <div className="feed-grain relative aspect-video overflow-hidden bg-[#071019]">
        {camera.poster ? (
          <img
            src={camera.poster}
            alt={`${camera.name} camera feed`}
            className={`h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04] ${
              offline ? "opacity-35 saturate-50" : "animate-drift"
            }`}
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0a1622] to-[#061019] text-fg-dim">
            <Aperture size={26} className="text-teal/60" />
            <span className="text-[10px] uppercase tracking-[0.18em]">Local stream</span>
          </div>
        )}

        {/* top overlays */}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2">
          <span className="live-chip">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                offline ? "bg-slate-500" : degraded ? "bg-amber" : "animate-blink bg-rose"
              }`}
            />
            {offline ? "No signal" : degraded ? "Degraded" : "Live"}
          </span>
          {stamp && (
            <span className="rounded-md bg-black/55 px-1.5 py-1 backdrop-blur-sm">
              <LiveStamp />
            </span>
          )}
        </div>

        {offline && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
            <VideoOff size={20} className="text-fg-dim" />
            <span className="text-[10px] uppercase tracking-[0.18em] text-fg-dim">Offline since {camera.lastEventAt ? timeAgo(camera.lastEventAt) : "—"}</span>
          </div>
        )}

        {/* bottom shade */}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
        {showFooter && (
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-2.5 pb-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-[12px] font-medium text-white">
                <StatusDot status={camera.status} size={5} />
                {camera.name}
              </p>
              <p className="truncate text-[10px] text-white/55">{camera.location}</p>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-[10px] text-white/60">
              {camera.signal > 60 ? <Signal size={11} /> : <SignalLow size={11} className="text-amber" />}
              {camera.signal}%
            </span>
          </div>
        )}

        <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/[0.04] transition group-hover:ring-teal/30" />
      </div>
  );

  if (onSelect) {
    return (
      <button type="button" onClick={onSelect} className={wrapClass} style={wrapStyle}>
        {body}
      </button>
    );
  }

  return (
    <Link href={`/cameras/${camera.id}`} className={wrapClass} style={wrapStyle}>
      {body}
    </Link>
  );
}
