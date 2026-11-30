"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Film,
  Gauge,
  Info,
  Layers,
  Play,
  Power,
  Radio,
  RotateCcw,
  Save,
  ScanLine,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Video,
  Wifi,
  Zap,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { CameraPlayer } from "@/components/CameraPlayer";
import { EventItem } from "@/components/EventItem";
import { PTZPad } from "@/components/PTZPad";
import { Modal } from "@/components/ui/Overlay";
import {
  EmptyState,
  Field,
  Meter,
  Pill,
  Slider,
  StatusDot,
  StatusPill,
  Switch,
} from "@/components/ui/primitives";
import { clock, duration, fullStamp, gb, timeAgo } from "@/lib/format";
import { fingerprint } from "@/lib/archlive";

type Tab = "live" | "recordings" | "motion" | "settings";

const TABS: { id: Tab; label: string; icon: typeof Video }[] = [
  { id: "live", label: "Live view", icon: Video },
  { id: "recordings", label: "Recordings", icon: Film },
  { id: "motion", label: "Motion & zones", icon: ScanLine },
  { id: "settings", label: "Settings", icon: Settings2 },
];

export default function CameraDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const {
    cameras,
    events,
    hydrated,
    updateCamera,
    removeCamera,
    disconnectCamera,
    addEvent,
    markEventRead,
    toast,
    runCommand,
    settings,
  } = useStore();

  const camera = cameras.find((c) => c.id === id);
  const [tab, setTab] = useState<Tab>("live");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    if (requested && TABS.some((t) => t.id === requested)) setTab(requested);
  }, []);

  const camEvents = useMemo(() => events.filter((e) => e.cameraId === id), [events, id]);

  if (hydrated && !camera) {
    return (
      <div className="py-16">
        <EmptyState
          icon={<Video size={20} />}
          title="Camera not found"
          body="This device may have been removed from the workspace. Pair it again to restore the stream."
          action={
            <Link href="/cameras" className="btn btn-primary btn-sm">
              Back to cameras
            </Link>
          }
        />
      </div>
    );
  }

  if (!camera) return null;

  const copyQrid = async () => {
    try {
      await navigator.clipboard.writeText(camera.qrid);
      toast("QR ID copied", { description: camera.qrid });
    } catch {
      toast("Copy failed", { description: "Your browser blocked clipboard access.", variant: "error" });
    }
  };

  const restart = () => {
    updateCamera(camera.id, { status: "online", latencyMs: 60 + Math.round(Math.random() * 40), signal: 90 });
    toast("Stream restarted", { description: `${camera.name} renegotiated its RTSP session.` });
  };

  const remove = () => {
    removeCamera(camera.id);
    toast("Camera removed", { description: `${camera.name} and its events were deleted.`, variant: "info" });
    router.push("/cameras");
  };

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/cameras" className="mb-2 inline-flex items-center gap-1 text-[11px] text-fg-muted transition hover:text-fg">
            <ArrowLeft size={11} /> All cameras
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em]">{camera.name}</h2>
            <StatusPill status={camera.status} />
            {camera.hasPtz && <Pill tone="violet">PTZ</Pill>}
            {camera.recording && (
              <Pill tone="rose">
                <span className="h-1.5 w-1.5 animate-blink rounded-full bg-rose" /> Recording
              </Pill>
            )}
          </div>
          <p className="mt-1 text-[12px] text-fg-muted">
            {camera.location} · {camera.model} · fw {camera.firmware}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={restart} className="btn btn-outline btn-sm">
            <RotateCcw size={12} /> Restart stream
          </button>
          <button
            onClick={() => runCommand(camera, { action: "snapshot" })}
            className="btn btn-outline btn-sm"
          >
            <Zap size={12} /> Capture
          </button>
          <Link href="/live" className="btn btn-primary btn-sm">
            <Radio size={12} /> Live wall
          </Link>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_316px]">
        {/* main column */}
        <div className="space-y-3">
          <CameraPlayer camera={camera} />

          {/* tab bar */}
          <div className="surface flex items-center gap-1 overflow-x-auto p-1.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium transition ${
                    active ? "bg-panel-3 text-fg shadow-[0_1px_0_rgba(255,255,255,.05)_inset]" : "text-fg-muted hover:text-fg"
                  }`}
                >
                  <Icon size={13} className={active ? "text-teal" : ""} />
                  {t.label}
                </button>
              );
            })}
            <span className="ml-auto hidden items-center gap-1.5 pr-2 font-mono text-[10px] text-fg-dim sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-teal" /> {camera.qrid}
            </span>
          </div>

          {tab === "live" && <LiveTab cameraId={camera.id} onOpenEvents={() => setTab("recordings")} />}
          {tab === "recordings" && <RecordingsTab cameraId={camera.id} />}
          {tab === "motion" && <MotionTab cameraId={camera.id} />}
          {tab === "settings" && (
            <SettingsTab cameraId={camera.id} onDelete={() => setConfirmDelete(true)} onDisconnect={() => {
              disconnectCamera(camera.id);
              toast("Camera disconnected", { description: "Stream stopped and recording paused.", variant: "info" });
            }} />
          )}
        </div>

        {/* right rail */}
        <aside className="space-y-3">
          <section className="surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[12.5px] font-semibold">Connection</h3>
              <span className="flex items-center gap-1 text-[10px] text-fg-dim">
                <span className="h-1.5 w-1.5 rounded-full bg-teal" />
                {settings.bridgeUrl ? "Bridge" : "Demo"}
              </span>
            </div>
            <div className="space-y-2.5">
              <Row label="Latency" value={camera.latencyMs ? `${camera.latencyMs} ms` : "—"} />
              <Row label="Signal" value={`${camera.signal}%`} meter={camera.signal} tone={camera.signal < 60 ? "amber" : "teal"} />
              <Row label="Bitrate" value={`${(camera.bitrateKbps / 1000).toFixed(1)} Mbps`} />
              <Row label="Uptime" value={`${camera.uptimePct.toFixed(2)}%`} />
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-3 text-[12.5px] font-semibold">Device</h3>
            <div className="space-y-2">
              <Row label="Model" value={camera.model} />
              <Row label="IP address" value={camera.ip} mono />
              <Row label="Firmware" value={camera.firmware} mono />
              <Row label="Source" value={camera.source === "demo" ? "Demo feed" : camera.source.toUpperCase()} />
              <button
                onClick={copyQrid}
                className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left transition hover:bg-white/[0.03]"
              >
                <span className="text-[11px] text-fg-dim">QR ID</span>
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-fg">
                  {camera.qrid}
                  <Copy size={10} className="text-fg-dim" />
                </span>
              </button>
              <p className="px-1 font-mono text-[9.5px] text-fg-dim">fp {fingerprint(camera.qrid)}</p>
            </div>
            <div className="mt-3 border-t border-line/50 pt-2.5">
              <div className="mb-1 flex items-center justify-between text-[10.5px]">
                <span className="text-fg-dim">Local storage</span>
                <span className="text-fg-muted">
                  {gb(camera.storageUsedGb)} / {gb(camera.storageTotalGb)}
                </span>
              </div>
              <Meter value={(camera.storageUsedGb / camera.storageTotalGb) * 100} height={4} />
            </div>
          </section>

          <section className="surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[12.5px] font-semibold">Pan · Tilt · Zoom</h3>
              {!camera.hasPtz && <span className="text-[10px] text-fg-dim">Not supported</span>}
            </div>
            <PTZPad
              disabled={!camera.hasPtz || camera.status === "offline"}
              onCommand={(command) => runCommand(camera, command)}
            />
          </section>

          <section className="surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[12.5px] font-semibold">Detections</h3>
              <button onClick={() => setTab("recordings")} className="text-[10px] text-teal hover:text-teal-bright">
                All
              </button>
            </div>
            {camEvents.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-fg-dim">No detections recorded yet.</p>
            ) : (
              <div className="space-y-0.5">
                {camEvents.slice(0, 4).map((e) => (
                  <EventItem
                    key={e.id}
                    event={e}
                    camera={camera}
                    compact
                    onClick={() => {
                      markEventRead(e.id);
                      setTab("recordings");
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Remove this camera?"
        description={`${camera.name} will be unpaired and its local events removed. Footage already exported stays intact.`}
        width="max-w-md"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={remove}>
              <Trash2 size={13} /> Remove camera
            </button>
          </>
        }
      >
        <div className="rounded-lg border border-rose/20 bg-rose/[0.06] px-3 py-2.5 text-[11.5px] leading-relaxed text-rose/90">
          Pairing code <span className="font-mono">{camera.qrid}</span> will be released. You will need the physical
          device or the ArchLive app to pair it again.
        </div>
      </Modal>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  meter,
  tone = "teal",
}: {
  label: string;
  value: string;
  mono?: boolean;
  meter?: number;
  tone?: "teal" | "amber";
}) {
  return (
    <div className="px-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-fg-dim">{label}</span>
        <span className={`text-[11px] text-fg ${mono ? "font-mono" : ""}`}>{value}</span>
      </div>
      {typeof meter === "number" && (
        <div className="mt-1">
          <Meter value={meter} tone={tone} height={3} />
        </div>
      )}
    </div>
  );
}

function LiveTab({ cameraId, onOpenEvents }: { cameraId: string; onOpenEvents: () => void }) {
  const { cameras, events } = useStore();
  const camera = cameras.find((c) => c.id === cameraId)!;
  const camEvents = events.filter((e) => e.cameraId === cameraId);
  const today = camEvents.filter(
    (e) => new Date(e.at).toDateString() === new Date().toDateString()
  ).length;

  const kpis = [
    { label: "Resolution", value: camera.resolution, icon: SlidersHorizontal, note: `${camera.fps} fps` },
    { label: "Bitrate", value: `${(camera.bitrateKbps / 1000).toFixed(1)}`, icon: Gauge, note: "Mbps avg" },
    { label: "Detections today", value: String(today), icon: ShieldAlert, note: `${camEvents.length} all time` },
    { label: "Retention", value: `${camera.retentionDays}d`, icon: Clock, note: `${gb(camera.storageUsedGb)} stored` },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="surface-flat p-3">
              <div className="flex items-center justify-between">
                <p className="text-[9.5px] uppercase tracking-[0.12em] text-fg-dim">{k.label}</p>
                <Icon size={12} className="text-fg-dim" />
              </div>
              <p className="mt-2 text-[18px] font-semibold leading-none tracking-tight">{k.value}</p>
              <p className="mt-1 text-[10px] text-fg-dim">{k.note}</p>
            </div>
          );
        })}
      </div>

      <div className="surface p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[12.5px] font-semibold">Recent detections</h3>
          <button onClick={onOpenEvents} className="text-[10.5px] text-teal hover:text-teal-bright">
            Open recordings
          </button>
        </div>
        {camEvents.length === 0 ? (
          <p className="py-6 text-center text-[11.5px] text-fg-muted">Nothing detected on this camera yet.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {camEvents.slice(0, 4).map((e) => (
              <EventItem key={e.id} event={e} camera={camera} />
            ))}
          </div>
        )}
      </div>

      <div className="surface flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-[10.5px] text-fg-dim">
        <span className="flex items-center gap-1.5">
          <Info size={11} /> Demo feeds replay a still frame; connect a stream URL for live pixels.
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <Wifi size={11} /> Added {timeAgo(camera.addedAt)}
        </span>
      </div>
    </div>
  );
}

function RecordingsTab({ cameraId }: { cameraId: string }) {
  const { cameras, events, toast, markEventRead } = useStore();
  const camera = cameras.find((c) => c.id === cameraId)!;
  const [day, setDay] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const clips = events.filter((e) => e.cameraId === cameraId && e.clipSeconds);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d;
  });

  const active = clips.find((c) => c.id === selected) ?? clips[0];
  const hourBuckets = Array.from({ length: 24 }, (_, h) => {
    const count = clips.filter((c) => new Date(c.at).getHours() === h && day === 0).length;
    return { hour: h, count };
  });

  return (
    <div className="space-y-3">
      <div className="surface p-4">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {days.map((d, i) => (
            <button
              key={i}
              onClick={() => setDay(i)}
              className={`flex h-10 min-w-[46px] flex-col items-center justify-center rounded-lg border px-2 transition ${
                day === i
                  ? "border-teal/40 bg-teal/10 text-teal"
                  : "border-line/60 bg-bg-soft/40 text-fg-muted hover:border-line hover:text-fg"
              }`}
            >
              <span className="text-[9px] uppercase tracking-[0.08em] opacity-70">
                {d.toLocaleDateString("en-US", { weekday: "short" })}
              </span>
              <span className="text-[12px] font-medium">{d.getDate()}</span>
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1.5 text-[10.5px] text-fg-dim">
            <span className="h-2 w-2 rounded-sm bg-teal/70" /> recorded
            <span className="ml-2 h-2 w-2 rounded-sm bg-rose/80" /> detection
          </div>
        </div>

        <div className="flex h-14 items-end gap-[2px]">
          {hourBuckets.map((b) => (
            <div key={b.hour} className="group relative flex-1">
              <div
                className={`h-14 w-full rounded-[2px] transition ${
                  b.count > 0 ? "bg-teal/60 group-hover:bg-teal" : "bg-teal/[0.13] group-hover:bg-teal/25"
                }`}
              />
              {b.count > 0 && (
                <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-rose shadow-[0_0_8px_rgba(251,113,133,.8)]" />
              )}
              <span className="pointer-events-none absolute -top-6 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-black/90 px-1.5 py-0.5 text-[9px] text-white group-hover:block">
                {String(b.hour).padStart(2, "0")}:00 · {b.count} event{b.count === 1 ? "" : "s"}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[9px] text-fg-dim">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>24:00</span>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-line/60 px-4 py-2.5">
            <h3 className="text-[12.5px] font-semibold">Clips</h3>
            <span className="text-[10px] text-fg-dim">{clips.length} this week</span>
          </div>
          {clips.length === 0 ? (
            <p className="px-4 py-10 text-center text-[11.5px] text-fg-muted">
              No clips recorded for this camera yet.
            </p>
          ) : (
            <div className="max-h-[340px] divide-y divide-line/40 overflow-y-auto">
              {clips.map((clip) => (
                <button
                  key={clip.id}
                  onClick={() => {
                    setSelected(clip.id);
                    markEventRead(clip.id);
                  }}
                  className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-white/[0.03] ${
                    active?.id === clip.id ? "bg-teal/[0.05]" : ""
                  }`}
                >
                  <span className="relative h-9 w-14 shrink-0 overflow-hidden rounded border border-line/60">
                    <img src={clip.thumb} alt="" className="h-full w-full object-cover" />
                    <span className="absolute inset-0 grid place-items-center bg-black/35">
                      <Play size={11} className="text-white/90" />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11.5px] font-medium capitalize text-fg">{clip.type} clip</span>
                    <span className="block text-[10px] text-fg-dim">
                      {clock(clip.at)} · {clip.clipSeconds ? duration(clip.clipSeconds) : "—"} ·{" "}
                      {(clip.clipSeconds ?? 0) * 1.4 > 10 ? ((clip.clipSeconds ?? 0) * 1.4 / 10).toFixed(1) : "4.2"} MB
                    </span>
                  </span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      toast("Export queued", {
                        description: "Clip export needs the storage bridge — configured in Settings.",
                        variant: "info",
                      });
                    }}
                    className="grid h-6 w-6 place-items-center rounded text-fg-dim transition hover:bg-white/10 hover:text-fg"
                    role="button"
                    aria-label="Export clip"
                  >
                    <Download size={12} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="surface overflow-hidden">
          <div className="relative aspect-video bg-black">
            {active ? (
              <>
                <img src={active.thumb} alt="" className="h-full w-full object-cover opacity-80" />
                <span className="absolute left-2 top-2 live-chip">
                  <Play size={8} /> Playback
                </span>
                <div className="absolute inset-x-2 bottom-2">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <div className="h-full w-1/3 rounded-full bg-teal" />
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[8.5px] text-white/70">
                    <span>00:00</span>
                    <span>{active.clipSeconds ? duration(active.clipSeconds) : "0:00"}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="grid h-full place-items-center text-[11px] text-fg-dim">No clip selected</div>
            )}
          </div>
          <div className="space-y-2 p-3">
            <p className="text-[11px] text-fg-muted">
              {active ? fullStamp(active.at) : "Choose a clip to preview"}
            </p>
            {active?.confidence && (
              <div className="flex items-center justify-between text-[10px] text-fg-dim">
                <span>Detection confidence</span>
                <span className="text-fg-muted">{active.confidence}%</span>
              </div>
            )}
            <button
              onClick={() =>
                toast("Playback started", {
                  description: "Streaming clip from local cache (demo source).",
                  variant: "info",
                })
              }
              className="btn btn-outline btn-sm w-full"
            >
              <Play size={11} /> Play clip
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MotionTab({ cameraId }: { cameraId: string }) {
  const { cameras, updateCamera, toast } = useStore();
  const camera = cameras.find((c) => c.id === cameraId)!;
  const [zones, setZones] = useState<boolean[]>(camera.zones);
  const [sensitivity, setSensitivity] = useState(camera.sensitivity);
  const [schedule, setSchedule] = useState("always");
  const [types, setTypes] = useState({ person: true, vehicle: true, pet: false });

  const toggleZone = (index: number) => {
    setZones((prev) => prev.map((z, i) => (i === index ? !z : z)));
  };

  const save = () => {
    updateCamera(camera.id, {
      zones,
      sensitivity,
      motionDetection: zones.some(Boolean),
      lastEventAt: camera.lastEventAt,
    });
    toast("Detection rules saved", {
      description: `${zones.filter(Boolean).length}/12 zones armed · sensitivity ${sensitivity}%`,
    });
  };

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="surface p-4">
        <div className="mb-2 flex items-center justify-between">
          <div>
            <h3 className="text-[12.5px] font-semibold">Detection zones</h3>
            <p className="text-[10.5px] text-fg-dim">Tap cells to arm or mute regions of the frame</p>
          </div>
          <Pill tone="teal">{zones.filter(Boolean).length}/12 armed</Pill>
        </div>
        <div className="relative overflow-hidden rounded-lg border border-line/70">
          {camera.poster ? (
            <img src={camera.poster} alt="Camera frame for zone editing" className="aspect-video w-full object-cover opacity-80" />
          ) : (
            <div className="grid aspect-video w-full place-items-center bg-panel-2 text-fg-dim">
              <ScanLine size={22} />
            </div>
          )}
          <div className="absolute inset-0 grid grid-cols-4 grid-rows-3">
            {zones.map((zone, i) => (
              <button
                key={i}
                onClick={() => toggleZone(i)}
                aria-label={`Zone ${i + 1} ${zone ? "armed" : "muted"}`}
                aria-pressed={zone}
                className={`relative border border-white/15 transition ${
                  zone ? "bg-teal/25 hover:bg-teal/35" : "bg-black/25 hover:bg-black/10"
                }`}
              >
                <span
                  className={`absolute left-1 top-1 font-mono text-[8.5px] ${
                    zone ? "text-teal" : "text-white/40"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex items-center gap-3 text-[10px] text-fg-dim">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-teal/50" /> armed</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-black/40 ring-1 ring-white/20" /> muted</span>
          <button
            className="ml-auto text-teal hover:text-teal-bright"
            onClick={() => setZones(Array.from({ length: 12 }, () => true))}
          >
            Arm all
          </button>
          <button className="text-fg-muted hover:text-fg" onClick={() => setZones(Array.from({ length: 12 }, () => false))}>
            Clear
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="surface p-4">
          <h3 className="mb-3 text-[12.5px] font-semibold">Sensitivity</h3>
          <Slider value={sensitivity} onChange={setSensitivity} suffix="%" />
          <p className="mt-2 text-[10.5px] leading-relaxed text-fg-dim">
            Higher values react to smaller movement, at the cost of more false positives.
          </p>
        </div>

        <div className="surface p-4">
          <h3 className="mb-2.5 text-[12.5px] font-semibold">Active schedule</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: "always", label: "24 / 7" },
              { id: "business", label: "Business hrs" },
              { id: "night", label: "Night only" },
              { id: "custom", label: "Custom" },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setSchedule(s.id)}
                className={`h-8 rounded-lg border text-[11px] transition ${
                  schedule === s.id
                    ? "border-teal/40 bg-teal/10 text-teal"
                    : "border-line/60 text-fg-muted hover:text-fg"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="surface p-4">
          <h3 className="mb-2.5 text-[12.5px] font-semibold">Object classes</h3>
          <div className="space-y-2.5">
            {(
              [
                ["person", "People"],
                ["vehicle", "Vehicles"],
                ["pet", "Animals"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-[11.5px] text-fg-muted">{label}</span>
                <Switch
                  checked={types[key]}
                  onChange={(v) => setTypes((prev) => ({ ...prev, [key]: v }))}
                  label={label}
                />
              </div>
            ))}
          </div>
        </div>

        <button onClick={save} className="btn btn-primary w-full">
          <Save size={13} /> Save detection rules
        </button>
      </div>
    </div>
  );
}

function SettingsTab({
  cameraId,
  onDelete,
  onDisconnect,
}: {
  cameraId: string;
  onDelete: () => void;
  onDisconnect: () => void;
}) {
  const { cameras, updateCamera, toast } = useStore();
  const camera = cameras.find((c) => c.id === cameraId)!;
  const [name, setName] = useState(camera.name);
  const [location, setLocation] = useState(camera.location);
  const [streamUrl, setStreamUrl] = useState(camera.streamUrl ?? "");
  const [retention, setRetention] = useState(camera.retentionDays);

  const saveIdentity = () => {
    updateCamera(camera.id, { name: name.trim() || camera.name, location: location.trim() || camera.location });
    toast("Camera updated", { description: "Name and location saved." });
  };

  const saveStream = () => {
    const source = !streamUrl
      ? "demo"
      : /\.m3u8(\?|$)/i.test(streamUrl)
        ? "hls"
        : /mjpeg|mjpg|action=stream/i.test(streamUrl)
          ? "mjpeg"
          : "hls";
    updateCamera(camera.id, { streamUrl: streamUrl.trim() || undefined, source });
    toast("Stream source saved", {
      description: streamUrl ? `Player will use ${source.toUpperCase()} playback.` : "Reverted to the demo still feed.",
    });
  };

  const toggles: { key: "recording" | "motionDetection" | "nightVision" | "audio"; label: string; hint: string }[] = [
    { key: "recording", label: "Continuous recording", hint: "Write a rolling 24/7 archive to storage" },
    { key: "motionDetection", label: "Motion detection", hint: "Arm AI detection for people and vehicles" },
    { key: "nightVision", label: "Night vision", hint: "Switch IR cut filter when ambient light drops" },
    { key: "audio", label: "Audio capture", hint: "Record the built-in microphone stream" },
  ];

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <section className="surface space-y-3 p-4">
        <h3 className="text-[12.5px] font-semibold">Identity</h3>
        <Field label="Camera name">
          <input className="input input-sm" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Location">
          <input className="input input-sm" value={location} onChange={(e) => setLocation(e.target.value)} />
        </Field>
        <button onClick={saveIdentity} className="btn btn-outline btn-sm w-full">
          <Save size={12} /> Save details
        </button>
      </section>

      <section className="surface space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[12.5px] font-semibold">Stream source</h3>
          <Pill tone="slate">{camera.source.toUpperCase()}</Pill>
        </div>
        <Field
          label="Stream URL"
          hint="HLS (.m3u8) and MJPEG URLs play directly in the browser. RTSP requires a local bridge."
        >
          <input
            className="input input-sm font-mono text-[11px]"
            placeholder="https://gateway.local/cam-lobby/index.m3u8"
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
          />
        </Field>
        <button onClick={saveStream} className="btn btn-outline btn-sm w-full">
          <Save size={12} /> Save stream
        </button>
      </section>

      <section className="surface space-y-3 p-4">
        <h3 className="text-[12.5px] font-semibold">Capabilities</h3>
        {toggles.map((t) => (
          <div key={t.key} className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11.5px] text-fg">{t.label}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-fg-dim">{t.hint}</p>
            </div>
            <Switch
              checked={Boolean(camera[t.key])}
              onChange={(v) => {
                updateCamera(camera.id, { [t.key]: v });
                toast(`${t.label} ${v ? "enabled" : "disabled"}`, { description: camera.name, variant: "info" });
              }}
              label={t.label}
            />
          </div>
        ))}
      </section>

      <section className="surface space-y-3 p-4">
        <h3 className="text-[12.5px] font-semibold">Retention</h3>
        <p className="text-[10.5px] leading-relaxed text-fg-dim">
          Keep footage for {retention} days before automatic rotation.
        </p>
        <Slider value={retention} min={1} max={90} onChange={setRetention} suffix="d" />
        <div className="flex items-center justify-between text-[10px] text-fg-dim">
          <span>1 day</span>
          <span>90 days</span>
        </div>
        <button
          onClick={() => {
            updateCamera(camera.id, { retentionDays: retention });
            toast("Retention updated", { description: `Footage older than ${retention} days will rotate out.` });
          }}
          className="btn btn-outline btn-sm w-full"
        >
          <Clock size={12} /> Apply retention
        </button>
      </section>

      <section className="surface space-y-2.5 p-4 md:col-span-2">
        <h3 className="text-[12.5px] font-semibold">Device actions</h3>
        <div className="flex flex-wrap gap-2">
          <button onClick={onDisconnect} className="btn btn-outline btn-sm">
            <Power size={12} /> Disconnect stream
          </button>
          <button
            onClick={() => toast("Reboot scheduled", { description: "Command sent through the camera bridge." })}
            className="btn btn-outline btn-sm"
          >
            <RotateCcw size={12} /> Reboot device
          </button>
          <Link href="/pair" className="btn btn-outline btn-sm">
            <ExternalLink size={12} /> Re-pair via QR
          </Link>
          <button onClick={onDelete} className="btn btn-danger btn-sm ml-auto">
            <Trash2 size={12} /> Remove camera
          </button>
        </div>
        <div className="flex items-start gap-2 border-t border-line/50 pt-2.5 text-[10.5px] leading-relaxed text-fg-dim">
          <Layers size={12} className="mt-0.5 shrink-0" />
          Events and clips for this device are stored in this browser. In production, point the console at the
          ArchLive cloud API by setting a bridge endpoint in Settings.
        </div>
      </section>
    </div>
  );
}
