"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCheck,
  ChevronRight,
  Download,
  Filter,
  Play,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { Drawer } from "@/components/ui/Overlay";
import { EventItem, EVENT_ICON, severityTone } from "@/components/EventItem";
import { EmptyState, Pill, Segmented, StatusDot } from "@/components/ui/primitives";
import { csvEscape, dayLabel, duration, eventLabel, fullStamp, timeAgo } from "@/lib/format";
import type { CameraEvent, EventType } from "@/lib/types";

type Range = "today" | "7d" | "all";
type SeverityFilter = "all" | "high" | "medium" | "low";

const TYPES: { id: EventType | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "person", label: "People" },
  { id: "vehicle", label: "Vehicles" },
  { id: "motion", label: "Motion" },
  { id: "audio", label: "Audio" },
  { id: "pet", label: "Animals" },
  { id: "system", label: "System" },
];

export default function EventsPage() {
  const { events, cameras, markAllRead, markEventRead, unread, toast } = useStore();
  const [type, setType] = useState<EventType | "all">("all");
  const [severity, setSeverity] = useState<SeverityFilter>("all");
  const [range, setRange] = useState<Range>("7d");
  const [cameraId, setCameraId] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const now = Date.now();
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (type !== "all" && e.type !== type) return false;
      if (severity !== "all" && e.severity !== severity) return false;
      if (cameraId !== "all" && e.cameraId !== cameraId) return false;
      if (range === "today") {
        const d = new Date(e.at);
        const t = new Date();
        if (d.toDateString() !== t.toDateString()) return false;
      }
      if (range === "7d" && now - new Date(e.at).getTime() > 7 * 86400000) return false;
      if (q) {
        const cam = cameras.find((c) => c.id === e.cameraId);
        const hay = `${cam?.name ?? ""} ${cam?.location ?? ""} ${e.type} ${e.note ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, type, severity, cameraId, range, query, cameras]);

  const grouped = useMemo(() => {
    const map = new Map<string, CameraEvent[]>();
    filtered.forEach((e) => {
      const key = dayLabel(e.at);
      map.set(key, [...(map.get(key) ?? []), e]);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const selected = events.find((e) => e.id === selectedId) ?? null;
  const selectedCamera = cameras.find((c) => c.id === selected?.cameraId);

  const exportCsv = () => {
    const header = ["id", "timestamp", "camera", "camera_id", "type", "severity", "confidence", "clip_seconds", "viewed", "note"];
    const rows = filtered.map((e) => {
      const cam = cameras.find((c) => c.id === e.cameraId);
      return [
        e.id,
        e.at,
        cam?.name ?? "",
        e.cameraId,
        e.type,
        e.severity,
        e.confidence ?? "",
        e.clipSeconds ?? "",
        e.viewed ? "yes" : "no",
        e.note ?? "",
      ]
        .map(csvEscape)
        .join(",");
    });
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `archlive-events-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Export ready", { description: `${filtered.length} events exported as CSV.` });
  };

  const openEvent = (id: string) => {
    setSelectedId(id);
    markEventRead(id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em]">Event log</h2>
          <Pill tone={unread > 0 ? "teal" : "slate"}>{unread} unread</Pill>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-dim" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search detections"
              className="input input-sm w-[190px] pl-8"
            />
          </div>
          <button onClick={() => { markAllRead(); toast("All events marked read"); }} className="btn btn-outline btn-sm">
            <CheckCheck size={12} /> Mark all read
          </button>
          <button onClick={exportCsv} className="btn btn-primary btn-sm" disabled={filtered.length === 0}>
            <Download size={12} /> Export CSV
          </button>
        </div>
      </div>

      <div className="surface flex flex-wrap items-center gap-3 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {TYPES.map((t) => (
            <button key={t.id} onClick={() => setType(t.id)} className={`chip ${type === t.id ? "chip-active" : ""}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter size={11} className="text-fg-dim" />
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as SeverityFilter)}
              className="h-7 rounded-lg border border-line/70 bg-bg-soft px-2 text-[11px] text-fg-muted outline-none"
            >
              <option value="all">Any severity</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={cameraId}
              onChange={(e) => setCameraId(e.target.value)}
              className="h-7 max-w-[160px] rounded-lg border border-line/70 bg-bg-soft px-2 text-[11px] text-fg-muted outline-none"
            >
              <option value="all">All cameras</option>
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <Segmented<Range>
            value={range}
            onChange={setRange}
            size="sm"
            options={[
              { value: "today", label: "Today" },
              { value: "7d", label: "7 days" },
              { value: "all", label: "All" },
            ]}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert size={18} />}
          title="No events match"
          body="Adjust the filters, or wait for the next detection to land."
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(([day, dayEvents]) => (
            <div key={day}>
              <div className="mb-2 flex items-center gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-dim">{day}</h3>
                <span className="text-[10px] text-fg-dim">· {dayEvents.length} events</span>
                <span className="h-px flex-1 bg-line/50" />
              </div>
              <div className="surface divide-y divide-line/40 overflow-hidden">
                {dayEvents.map((event) => {
                  const cam = cameras.find((c) => c.id === event.cameraId);
                  const Icon = EVENT_ICON[event.type];
                  return (
                    <button
                      key={event.id}
                      onClick={() => openEvent(event.id)}
                      className="group flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-white/[0.025]"
                    >
                      <span className="relative h-12 w-[76px] shrink-0 overflow-hidden rounded-lg border border-line/60">
                        <img src={event.thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
                        <span className="absolute inset-0 grid place-items-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                          <Play size={13} className="text-white" />
                        </span>
                        {!event.viewed && (
                          <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-teal ring-2 ring-black/40" />
                        )}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <Icon size={12} className="text-fg-muted" />
                          <span className="text-[12.5px] font-medium text-fg">{eventLabel(event.type)}</span>
                          <Pill tone={severityTone(event.severity)}>{event.severity}</Pill>
                          {event.confidence && (
                            <span className="font-mono text-[10px] text-fg-dim">{event.confidence}% match</span>
                          )}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-fg-dim">
                          <StatusDot status={cam?.status ?? "offline"} size={5} />
                          <span className="truncate">{cam?.name ?? "Unknown camera"}</span>
                          <span>·</span>
                          <span>{cam?.location}</span>
                        </span>
                      </span>

                      <span className="hidden w-24 shrink-0 text-right sm:block">
                        <span className="block text-[11px] text-fg-muted">
                          {new Date(event.at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="block text-[10px] text-fg-dim">{timeAgo(event.at)}</span>
                      </span>
                      <span className="hidden w-14 text-right font-mono text-[10px] text-fg-dim md:block">
                        {event.clipSeconds ? duration(event.clipSeconds) : "—"}
                      </span>
                      <ChevronRight size={14} className="shrink-0 text-fg-dim transition group-hover:text-fg" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? eventLabel(selected.type) : "Event"}
        subtitle={selected ? fullStamp(selected.at) : undefined}
        footer={
          selected && (
            <div className="flex items-center gap-2">
              <Link href={`/cameras/${selected.cameraId}`} className="btn btn-primary btn-sm flex-1">
                Open live view <ArrowUpRight size={12} />
              </Link>
              <button
                onClick={() => toast("Clip export queued", { description: "Attach the storage bridge to export media.", variant: "info" })}
                className="btn btn-outline btn-sm"
              >
                <Download size={12} /> Clip
              </button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="feed-grain relative overflow-hidden rounded-xl border border-line/70">
              <img src={selected.thumb} alt="" className="aspect-video w-full object-cover" />
              <span className="absolute left-2 top-2 live-chip">
                <Play size={8} /> {selected.clipSeconds ? `${duration(selected.clipSeconds)} clip` : "Snapshot"}
              </span>
              <div className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-white/25">
                <div className="h-full w-1/4 rounded-full bg-teal" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                ["Camera", selectedCamera?.name ?? "—"],
                ["Severity", selected.severity],
                ["Type", selected.type],
                ["Confidence", selected.confidence ? `${selected.confidence}%` : "—"],
                ["Duration", selected.clipSeconds ? duration(selected.clipSeconds) : "snapshot"],
                ["Reviewed", selected.viewed ? "yes" : "just now"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-line/60 bg-bg-soft/50 px-2.5 py-2">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-fg-dim">{k}</p>
                  <p className="mt-0.5 truncate text-[11.5px] capitalize text-fg">{v}</p>
                </div>
              ))}
            </div>

            {selected.note && (
              <div className="rounded-lg border border-line/60 bg-bg-soft/50 px-3 py-2.5">
                <p className="label mb-1">Analyst note</p>
                <p className="text-[11.5px] leading-relaxed text-fg-muted">{selected.note}</p>
              </div>
            )}

            <div className="rounded-lg border border-line/60 bg-bg-soft/50 px-3 py-2.5">
              <p className="label mb-1.5">Detection location</p>
              <p className="text-[11.5px] leading-relaxed text-fg-muted">
                {selectedCamera?.location} · zones{" "}
                {selectedCamera ? `${selectedCamera.zones.filter(Boolean).length}/12 armed` : "—"}
              </p>
              <div className="mt-2 grid grid-cols-4 gap-0.5">
                {Array.from({ length: 12 }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3 rounded-[2px] ${
                      selectedCamera?.zones[i] ? "bg-teal/40" : "bg-white/[0.05]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
