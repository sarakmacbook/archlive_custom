"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Camera as CameraIcon,
  ChevronRight,
  HardDrive,
  Plus,
  QrCode,
  Radio,
  ScanLine,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { CameraTile } from "@/components/CameraTile";
import { EventItem } from "@/components/EventItem";
import { Meter, Pill, Ring, Sparkline, StatusDot } from "@/components/ui/primitives";
import { gb, timeAgo } from "@/lib/format";

const ACTIVITY_ICON = {
  pair: QrCode,
  settings: Settings2,
  alert: AlertTriangle,
  stream: Radio,
  zone: ScanLine,
} as const;

export default function DashboardPage() {
  const { cameras, events, activity, settings, openAddCamera } = useStore();
  const router = useRouter();

  const online = cameras.filter((c) => c.status === "online").length;
  const recording = cameras.filter((c) => c.recording).length;
  const offline = cameras.filter((c) => c.status === "offline");
  const degraded = cameras.filter((c) => c.status === "warning");

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const { todayEvents, unread } = useMemo(() => {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return {
      todayEvents: events.filter((e) => new Date(e.at).getTime() >= start),
      unread: events.filter((e) => !e.viewed).length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  const totalStorage = cameras.reduce((a, c) => a + c.storageTotalGb, 0);
  const usedStorage = cameras.reduce((a, c) => a + c.storageUsedGb, 0);
  const storagePct = totalStorage ? (usedStorage / totalStorage) * 100 : 0;
  const avgUptime = cameras.length ? cameras.reduce((a, c) => a + c.uptimePct, 0) / cameras.length : 0;

  const stats = [
    {
      label: "Cameras online",
      value: `${online}/${cameras.length}`,
      sub: `${recording} recording · ${degraded.length} degraded`,
      icon: CameraIcon,
      color: "#2dd4bf",
      series: [2, 3, 3, 4, 4, 3, 4, 5, 4, online || 1],
    },
    {
      label: "Events today",
      value: String(todayEvents.length),
      sub: `${unread} awaiting review`,
      icon: ShieldAlert,
      color: "#38bdf8",
      series: [3, 5, 4, 7, 6, 9, 5, 8, 6, Math.max(todayEvents.length, 2)],
    },
    {
      label: "Storage used",
      value: `${(usedStorage / 1000).toFixed(2)} TB`,
      sub: `${Math.round(storagePct)}% of ${(totalStorage / 1000).toFixed(1)} TB`,
      icon: HardDrive,
      color: "#a78bfa",
      series: [22, 28, 34, 38, 44, 49, 55, 61, 67, 72],
    },
    {
      label: "Avg uptime",
      value: `${avgUptime.toFixed(2)}%`,
      sub: "rolling 30-day window",
      icon: Activity,
      color: "#34d399",
      series: [98.4, 98.9, 99.2, 99, 99.4, 99.1, 99.6, 99.3, 99.7, avgUptime || 99],
    },
  ];

  const wallCameras = cameras.slice(0, 4);
  const storageParts = [
    { label: "Continuous footage", value: usedStorage * 0.82, color: "#2dd4bf" },
    { label: "Detection clips", value: usedStorage * 0.13, color: "#38bdf8" },
    { label: "Snapshots", value: usedStorage * 0.05, color: "#a78bfa" },
  ];
  const health = [
    { label: "Network throughput", value: 78, tone: "teal" as const, note: "412 Mbps" },
    { label: "Detection engine", value: 92, tone: "cyan" as const, note: "12 ms inference" },
    { label: "Storage write I/O", value: 64, tone: "violet" as const, note: "88 MB/s" },
  ];

  return (
    <div className="space-y-5">
      {/* greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-fg-dim">
            {settings.workspace} · {settings.timezone.replace("_", " ")}
          </p>
          <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em]">
            {greeting}, {settings.owner.split(" ")[0]}.
          </h2>
          <p className="mt-1 text-[12.5px] text-fg-muted">
            {offline.length === 0
              ? "Every paired camera is reporting normally."
              : `${offline.length} camera${offline.length > 1 ? "s" : ""} ${offline.length > 1 ? "need" : "needs"} attention.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/pair" className="btn btn-outline">
            <QrCode size={14} />
            Pair device
          </Link>
          <button onClick={openAddCamera} className="btn btn-primary">
            <Plus size={14} />
            Add camera
          </button>
        </div>
      </div>

      {(offline.length > 0 || degraded.length > 0) && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber/25 bg-amber/[0.06] px-3.5 py-2.5">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-amber/15 text-amber">
            <AlertTriangle size={14} />
          </span>
          <p className="flex-1 text-[12px] text-fg/90">
            {offline.length > 0 && (
              <>
                <span className="font-medium">{offline.map((c) => c.name).join(", ")}</span> offline
              </>
            )}
            {offline.length > 0 && degraded.length > 0 && " · "}
            {degraded.length > 0 && (
              <>
                <span className="font-medium">{degraded.map((c) => c.name).join(", ")}</span> on a degraded link
              </>
            )}
            <span className="text-fg-muted"> — recordings may have gaps.</span>
          </p>
          <Link href="/cameras" className="btn btn-outline btn-sm shrink-0">
            Review devices <ChevronRight size={12} />
          </Link>
        </div>
      )}

      {/* stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="surface relative overflow-hidden p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="label">{stat.label}</p>
                  <p className="stat-value mt-2.5">{stat.value}</p>
                </div>
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line/60 bg-panel-2/80"
                  style={{ color: stat.color }}
                >
                  <Icon size={15} />
                </span>
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="truncate pb-0.5 text-[11px] text-fg-muted">{stat.sub}</p>
                <span className="pointer-events-none shrink-0 opacity-90">
                  <Sparkline data={stat.series} stroke={stat.color} width={92} height={30} />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
        {/* left column */}
        <div className="space-y-4">
          <section className="surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-[-0.01em]">
                  <Radio size={14} className="text-teal" />
                  Live wall
                </h3>
                <p className="mt-0.5 text-[11px] text-fg-muted">Low-latency previews from paired devices</p>
              </div>
              <Link href="/live" className="btn btn-ghost btn-sm">
                Open wall <ArrowUpRight size={12} />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {wallCameras.map((camera) => (
                <CameraTile key={camera.id} camera={camera} />
              ))}
            </div>
          </section>

          <section className="surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/60 px-4 py-3">
              <h3 className="text-[13.5px] font-semibold tracking-[-0.01em]">All cameras</h3>
              <Link href="/cameras" className="btn btn-ghost btn-sm">
                Manage <ChevronRight size={12} />
              </Link>
            </div>
            <div className="divide-y divide-line/40">
              {cameras.map((camera) => {
                const camEvents = events.filter((e) => e.cameraId === camera.id);
                const last = camEvents[0];
                return (
                  <Link
                    key={camera.id}
                    href={`/cameras/${camera.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-white/[0.025]"
                  >
                    <span className="relative h-8 w-12 shrink-0 overflow-hidden rounded-md border border-line/60">
                      {camera.poster ? (
                        <img src={camera.poster} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center bg-panel-2 text-fg-dim">
                          <CameraIcon size={12} />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <StatusDot status={camera.status} size={6} />
                        <span className="truncate text-[12.5px] font-medium text-fg">{camera.name}</span>
                        {camera.hasPtz && <Pill tone="slate">PTZ</Pill>}
                      </span>
                      <span className="mt-0.5 block truncate text-[10.5px] text-fg-dim">
                        {camera.location} · {camera.model}
                      </span>
                    </span>
                    <span className="hidden w-24 shrink-0 text-right sm:block">
                      <span className="block text-[10px] uppercase tracking-[0.1em] text-fg-dim">Last event</span>
                      <span className="block text-[11px] text-fg-muted">{last ? timeAgo(last.at) : "—"}</span>
                    </span>
                    <span className="hidden w-24 shrink-0 items-center gap-1.5 md:flex">
                      <Meter value={camera.signal} tone={camera.signal < 60 ? "amber" : "teal"} />
                      <span className="w-7 text-right font-mono text-[10px] text-fg-dim">{camera.signal}</span>
                    </span>
                    <ChevronRight size={14} className="shrink-0 text-fg-dim" />
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* right rail */}
        <div className="space-y-4">
          <Link
            href="/pair"
            className="group relative block overflow-hidden rounded-2xl border border-teal/20 bg-gradient-to-br from-teal/[0.10] via-panel to-panel p-4 transition hover:border-teal/40"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="label text-teal/80">Quick pair</p>
                <p className="mt-1.5 text-[13.5px] font-medium">Add a device by QR</p>
                <p className="mt-1 max-w-[190px] text-[11px] leading-relaxed text-fg-muted">
                  Show a code to the ArchLive app or scan the camera screen.
                </p>
              </div>
              <QrCode size={30} className="text-teal/60" />
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-[11px] text-teal">
              Open pairing studio <ArrowUpRight size={11} />
            </span>
            <span className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-teal/10 blur-2xl" />
          </Link>

          <section className="surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold">Recent activity</h3>
              <Link href="/events" className="text-[10.5px] text-teal hover:text-teal-bright">
                View all
              </Link>
            </div>
            <div className="space-y-0.5">
              {activity.slice(0, 5).map((a) => {
                const Icon = ACTIVITY_ICON[a.kind];
                return (
                  <div key={a.id} className="flex items-start gap-2.5 rounded-lg px-1 py-1.5">
                    <span
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md ${
                        a.kind === "alert" ? "bg-amber/12 text-amber" : "bg-white/[0.05] text-fg-muted"
                      }`}
                    >
                      <Icon size={11} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] leading-snug text-fg/90">{a.text}</p>
                      <p className="mt-0.5 text-[10px] text-fg-dim">{timeAgo(a.at)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold">Storage</h3>
              <span className="text-[10px] uppercase tracking-[0.1em] text-fg-dim">Cloud</span>
            </div>
            <div className="flex items-center gap-4">
              <Ring value={storagePct / 100} size={98} thickness={8} sub="used" />
              <div className="flex-1 space-y-2">
                {storageParts.map((p) => (
                  <div key={p.label} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: p.color }} />
                    <span className="flex-1 truncate text-[10.5px] text-fg-muted">{p.label}</span>
                    <span className="text-[10.5px] font-medium tabular-nums text-fg">{gb(p.value)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line/50 pt-2.5 text-[10.5px]">
              <span className="text-fg-dim">{settings.retentionDays}-day retention</span>
              <Link href="/settings" className="text-teal hover:text-teal-bright">
                Configure
              </Link>
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-3 text-[13px] font-semibold">Pipeline health</h3>
            <div className="space-y-3">
              {health.map((h) => (
                <div key={h.label}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] text-fg-muted">{h.label}</span>
                    <span className="shrink-0 font-mono text-[10px] text-fg-dim">{h.note}</span>
                  </div>
                  <Meter value={h.value} tone={h.tone} height={4} />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line/50 pt-2.5">
              <span className="flex items-center gap-1.5 text-[10.5px] text-fg-dim">
                <span className="h-1.5 w-1.5 rounded-full bg-teal" />
                {settings.bridgeUrl ? "Bridge connected" : "Demo mode · no bridge"}
              </span>
              <Link href="/settings" className="text-[10.5px] text-teal hover:text-teal-bright">
                Setup
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* recent events strip */}
      <section className="surface p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[13.5px] font-semibold tracking-[-0.01em]">Latest detections</h3>
          <Link href="/events" className="btn btn-ghost btn-sm">
            Event log <ChevronRight size={12} />
          </Link>
        </div>
        <div className="grid gap-1 md:grid-cols-2">
          {events.slice(0, 4).map((event) => (
            <EventItem
              key={event.id}
              event={event}
              camera={cameras.find((c) => c.id === event.cameraId)}
              onClick={() => router.push("/events")}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
