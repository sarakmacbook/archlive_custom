import type { Camera, CameraEvent, Severity } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function timeAgo(iso: string, now: number = Date.now()) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

export function clock(iso: string) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function clockSeconds(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function dayLabel(iso: string, now: number = Date.now()) {
  const d = new Date(iso);
  const today = new Date(now);
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const delta = Math.round((startOf(today) - startOf(d)) / 86400000);
  if (delta === 0) return "Today";
  if (delta === 1) return "Yesterday";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function dateLong(d: Date) {
  return `${d.toLocaleDateString("en-US", { weekday: "long" })}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function fullStamp(iso: string) {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${clockSeconds(d)}`;
}

export function duration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${pad(s)}`;
}

export function gb(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(2)} TB`;
  return `${n.toFixed(n < 10 ? 1 : 0)} GB`;
}

export function pct(n: number) {
  return `${Math.round(n)}%`;
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function severityColor(sev: Severity) {
  if (sev === "high") return "rose";
  if (sev === "medium") return "amber";
  return "cyan";
}

export function eventLabel(type: CameraEvent["type"]) {
  switch (type) {
    case "person":
      return "Person detected";
    case "vehicle":
      return "Vehicle detected";
    case "motion":
      return "Motion detected";
    case "audio":
      return "Sound detected";
    case "pet":
      return "Animal detected";
    default:
      return "System notice";
  }
}

export function cameraStatusLabel(c: Camera) {
  if (c.status === "online") return "Online";
  if (c.status === "warning") return "Degraded";
  return "Offline";
}

export function csvEscape(v: string | number | undefined) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3600_000).toISOString();
}

export function seedTime(hours: number, minutes = 0) {
  return new Date(Date.now() - hours * 3600_000 - minutes * 60_000).toISOString();
}
