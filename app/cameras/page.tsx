"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ChevronRight,
  Grid2x2,
  List,
  Plus,
  QrCode,
  Search,
  Settings2,
  Video,
  Wifi,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState, Meter, Pill, Segmented, StatusDot, StatusPill } from "@/components/ui/primitives";
import { cameraStatusLabel, gb, timeAgo } from "@/lib/format";
import type { CameraStatus } from "@/lib/types";

type Filter = "all" | CameraStatus | "ptz";
type View = "grid" | "table";

export default function CamerasPage() {
  const { cameras, events, openAddCamera } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<View>("grid");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cameras.filter((c) => {
      const matchesFilter =
        filter === "all" ? true : filter === "ptz" ? c.hasPtz : c.status === filter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.ip.includes(q) ||
        c.qrid.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [cameras, filter, query]);

  const counts = {
    all: cameras.length,
    online: cameras.filter((c) => c.status === "online").length,
    offline: cameras.filter((c) => c.status === "offline").length,
    warning: cameras.filter((c) => c.status === "warning").length,
    ptz: cameras.filter((c) => c.hasPtz).length,
  };

  const lastEventFor = (id: string) => events.find((e) => e.cameraId === id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em]">Devices</h2>
          <Pill tone="slate">{cameras.length} paired</Pill>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-dim" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, IP, QR ID"
              className="input input-sm w-[220px] pl-8"
            />
          </div>
          <Segmented<View>
            value={view}
            onChange={setView}
            size="sm"
            options={[
              { value: "grid", label: <Grid2x2 size={13} /> },
              { value: "table", label: <List size={13} /> },
            ]}
          />
          <button onClick={openAddCamera} className="btn btn-primary btn-sm">
            <Plus size={13} /> Add camera
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ["all", `All ${counts.all}`],
            ["online", `Online ${counts.online}`],
            ["warning", `Degraded ${counts.warning}`],
            ["offline", `Offline ${counts.offline}`],
            ["ptz", `PTZ ${counts.ptz}`],
          ] as [Filter, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`chip ${filter === key ? "chip-active" : ""}`}
          >
            {label}
          </button>
        ))}
        <Link href="/pair" className="ml-auto hidden items-center gap-1 text-[11px] text-fg-muted transition hover:text-teal sm:flex">
          <QrCode size={12} /> Pairing studio
          <ChevronRight size={11} />
        </Link>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Video size={18} />}
          title="No cameras match"
          body={
            cameras.length === 0
              ? "Pair your first camera with its ArchLive QR code, or connect a stream URL."
              : "Try a different filter or clear the search field."
          }
          action={
            <button onClick={openAddCamera} className="btn btn-primary btn-sm">
              <Plus size={13} /> Add camera
            </button>
          }
        />
      ) : view === "grid" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((camera) => {
            const last = lastEventFor(camera.id);
            const offline = camera.status === "offline";
            return (
              <div key={camera.id} className="group surface relative overflow-hidden transition hover:border-line">
                <Link href={`/cameras/${camera.id}`} className="block">
                  <div className="feed-grain relative aspect-[16/9] overflow-hidden bg-[#071019]">
                    {camera.poster ? (
                      <img
                        src={camera.poster}
                        alt=""
                        className={`h-full w-full object-cover transition duration-700 group-hover:scale-[1.03] ${
                          offline ? "opacity-35 saturate-50" : ""
                        }`}
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#0a1622] to-[#061019] text-fg-dim">
                        <Video size={22} />
                      </div>
                    )}
                    <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2">
                      <StatusPill status={camera.status} />
                      <span className="rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[9.5px] text-white/70 backdrop-blur-sm">
                        {camera.ip}
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
                  </div>

                  <div className="space-y-2.5 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-[13px] font-medium">{camera.name}</p>
                        <p className="mt-0.5 truncate text-[10.5px] text-fg-dim">{camera.location}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {camera.hasPtz && <Pill tone="violet">PTZ</Pill>}
                        {camera.recording && <Pill tone="rose">REC</Pill>}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      {[
                        { label: "Res", value: camera.resolution },
                        { label: "FPS", value: String(camera.fps) },
                        { label: "Signal", value: `${camera.signal}%` },
                      ].map((item) => (
                        <div key={item.label} className="rounded-lg border border-line/50 bg-bg-soft/50 py-1.5">
                          <p className="text-[9px] uppercase tracking-[0.1em] text-fg-dim">{item.label}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-fg">{item.value}</p>
                        </div>
                      ))}
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px]">
                        <span className="text-fg-dim">
                          {gb(camera.storageUsedGb)} / {gb(camera.storageTotalGb)}
                        </span>
                        <span className="text-fg-dim">{camera.retentionDays}d retention</span>
                      </div>
                      <Meter
                        value={(camera.storageUsedGb / camera.storageTotalGb) * 100}
                        tone={camera.storageUsedGb / camera.storageTotalGb > 0.85 ? "amber" : "teal"}
                        height={4}
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-line/40 pt-2 text-[10.5px] text-fg-dim">
                      <span className="flex items-center gap-1">
                        <Wifi size={10} /> {camera.model}
                      </span>
                      <span>{last ? `last event ${timeAgo(last.at)}` : "no events"}</span>
                    </div>
                  </div>
                </Link>

                <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                  <Link
                    href={`/cameras/${camera.id}?tab=settings`}
                    className="grid h-7 w-7 place-items-center rounded-md border border-white/10 bg-black/50 text-white/75 backdrop-blur-sm transition hover:bg-black/70 hover:text-white"
                    aria-label={`Configure ${camera.name}`}
                  >
                    <Settings2 size={12} />
                  </Link>
                </div>
              </div>
            );
          })}

          <Link
            href="/pair"
            className="flex min-h-[220px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-line/80 px-6 text-center transition hover:border-teal/40 hover:bg-teal/[0.03]"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-line/70 bg-panel-2 text-teal">
              <QrCode size={18} />
            </span>
            <span className="text-[12.5px] font-medium text-fg">Pair another camera</span>
            <span className="max-w-[200px] text-[11px] leading-relaxed text-fg-dim">
              Scan a QR code from the device or the ArchLive app.
            </span>
          </Link>
        </div>
      ) : (
        <div className="surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line/60 text-[9.5px] uppercase tracking-[0.14em] text-fg-dim">
                  <th className="px-4 py-2.5 font-semibold">Camera</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-3 py-2.5 font-semibold">Network</th>
                  <th className="px-3 py-2.5 font-semibold">Stream</th>
                  <th className="px-3 py-2.5 font-semibold">Storage</th>
                  <th className="px-3 py-2.5 font-semibold">Last event</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line/40">
                {filtered.map((camera) => {
                  const last = lastEventFor(camera.id);
                  return (
                    <tr key={camera.id} className="group transition hover:bg-white/[0.025]">
                      <td className="px-4 py-2.5">
                        <Link href={`/cameras/${camera.id}`} className="flex items-center gap-2.5">
                          <span className="h-8 w-12 shrink-0 overflow-hidden rounded-md border border-line/60 bg-panel-2">
                            {camera.poster && <img src={camera.poster} alt="" className="h-full w-full object-cover" />}
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              <StatusDot status={camera.status} size={6} />
                              <span className="truncate text-[12px] font-medium text-fg">{camera.name}</span>
                            </span>
                            <span className="mt-0.5 block truncate text-[10px] text-fg-dim">{camera.location}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-[11.5px] text-fg-muted">{cameraStatusLabel(camera)}</td>
                      <td className="px-3 py-2.5">
                        <span className="font-mono text-[11px] text-fg-muted">{camera.ip}</span>
                        <span className="mt-1 block w-16">
                          <Meter value={camera.signal} tone={camera.signal < 60 ? "amber" : "teal"} height={3} />
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[10.5px] text-fg-muted">
                        {camera.resolution} · {camera.fps}fps
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="text-[11px] text-fg-muted">
                          {Math.round((camera.storageUsedGb / camera.storageTotalGb) * 100)}%
                        </span>
                        <span className="mt-1 block w-16">
                          <Meter value={(camera.storageUsedGb / camera.storageTotalGb) * 100} height={3} />
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-fg-muted">{last ? timeAgo(last.at) : "—"}</td>
                      <td className="px-3 py-2.5 text-right">
                        <Link
                          href={`/cameras/${camera.id}`}
                          className="inline-flex items-center gap-1 text-[11px] text-teal opacity-0 transition group-hover:opacity-100"
                        >
                          Open <ChevronRight size={11} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
