"use client";

import type { ReactNode } from "react";
import type { CameraStatus } from "@/lib/types";

export type Tone = "teal" | "amber" | "rose" | "cyan" | "violet" | "slate" | "emerald";

const TONE_CLASS: Record<Tone, string> = {
  teal: "border-teal/30 bg-teal/10 text-teal",
  emerald: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  amber: "border-amber/30 bg-amber/10 text-amber",
  rose: "border-rose/30 bg-rose/10 text-rose",
  cyan: "border-cyan/30 bg-cyan/10 text-cyan",
  violet: "border-violet/30 bg-violet/10 text-violet",
  slate: "border-line bg-white/[0.04] text-fg-muted",
};

export function Pill({ tone = "slate", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`pill ${TONE_CLASS[tone]} ${className}`}>{children}</span>;
}

export function StatusDot({ status, size = 7 }: { status: CameraStatus; size?: number }) {
  const color =
    status === "online" ? "#34d399" : status === "warning" ? "#fbbf24" : "#64748b";
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      <span className="absolute inset-0 rounded-full" style={{ background: color }} />
      {status === "online" && (
        <span
          className="absolute inset-0 animate-ping rounded-full opacity-60"
          style={{ background: color, animationDuration: "2.4s" }}
        />
      )}
    </span>
  );
}

export function StatusPill({ status }: { status: CameraStatus }) {
  const tone: Tone = status === "online" ? "emerald" : status === "warning" ? "amber" : "slate";
  const label = status === "online" ? "Online" : status === "warning" ? "Degraded" : "Offline";
  return (
    <Pill tone={tone}>
      <StatusDot status={status} size={6} />
      {label}
    </Pill>
  );
}

export function Sparkline({
  data,
  stroke = "#2dd4bf",
  height = 34,
  width = 110,
  fill = true,
}: {
  data: number[];
  stroke?: string;
  height?: number;
  width?: number;
  fill?: boolean;
}) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const step = width / Math.max(1, data.length - 1);
  const points = data.map((d, i) => {
    const x = i * step;
    const y = height - 3 - ((d - min) / span) * (height - 8);
    return [x, y] as const;
  });
  const line = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  const id = `sp-${stroke.replace("#", "")}-${data.length}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`} />}
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="2.2" fill={stroke} />
    </svg>
  );
}

export function Ring({
  value,
  size = 132,
  thickness = 10,
  label,
  sub,
  color = "#2dd4bf",
}: {
  value: number;
  size?: number;
  thickness?: number;
  label?: string;
  sub?: string;
  color?: string;
}) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#172639" strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${c * clamped} ${c}`}
          style={{ transition: "stroke-dasharray .6s cubic-bezier(.22,1,.36,1)", filter: `drop-shadow(0 0 6px ${color}55)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-semibold leading-none tracking-tight" style={{ fontVariantNumeric: "tabular-nums" }}>
          {label ?? `${Math.round(clamped * 100)}%`}
        </span>
        {sub && <span className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-fg-dim">{sub}</span>}
      </div>
    </div>
  );
}

export function Meter({
  value,
  tone = "teal",
  height = 5,
  className = "",
}: {
  value: number;
  tone?: Tone;
  height?: number;
  className?: string;
}) {
  const color =
    tone === "rose" ? "#fb7185" : tone === "amber" ? "#fbbf24" : tone === "cyan" ? "#38bdf8" : "#2dd4bf";
  return (
    <div className={`w-full overflow-hidden rounded-full bg-white/[0.06] ${className}`} style={{ height }}>
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: `linear-gradient(90deg, ${color}99, ${color})`,
          boxShadow: `0 0 10px ${color}55`,
        }}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
}: {
  options: { value: T; label: ReactNode; icon?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div className={`inline-flex items-center gap-0.5 rounded-xl border border-line/70 bg-bg-soft/60 p-0.5 ${size === "sm" ? "h-8" : "h-9"}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`inline-flex h-full items-center gap-1.5 rounded-[9px] px-2.5 text-[12px] font-medium transition ${
            value === o.value ? "bg-panel-3 text-fg shadow-[0_1px_0_rgba(255,255,255,.05)_inset]" : "text-fg-muted hover:text-fg"
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full border transition-colors duration-200 disabled:opacity-40 ${
        checked ? "border-teal/50 bg-teal/80" : "border-line bg-panel-3"
      }`}
    >
      <span
        className={`inline-block h-[16px] w-[16px] rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? "translate-x-[19px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  suffix,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-4 w-full cursor-pointer"
        style={{
          background: `linear-gradient(90deg, #2dd4bf ${((value - min) / (max - min)) * 100}%, #1d2c3d ${
            ((value - min) / (max - min)) * 100
          }%)`,
          backgroundSize: "100% 4px",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          borderRadius: 999,
        }}
      />
      <span className="w-12 shrink-0 text-right text-[12px] tabular-nums text-fg-muted">
        {value}
        {suffix}
      </span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line/70 px-6 py-14 text-center">
      {icon && <div className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel-2 text-fg-muted">{icon}</div>}
      <div>
        <p className="text-[14px] font-medium text-fg">{title}</p>
        {body && <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-fg-muted">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label mb-1.5 block">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[11px] leading-relaxed text-fg-dim">{hint}</span>}
    </label>
  );
}
