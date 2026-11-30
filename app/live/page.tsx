"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Grid2x2, LayoutGrid, Maximize2, Plus, Radio, RefreshCw, Square, Video } from "lucide-react";
import { useStore } from "@/lib/store";
import { CameraPlayer } from "@/components/CameraPlayer";
import { CameraTile } from "@/components/CameraTile";
import { EmptyState, Meter, Segmented, StatusDot, Switch } from "@/components/ui/primitives";
import { cameraStatusLabel } from "@/lib/format";

type Layout = "1" | "4" | "9";

export default function LiveWallPage() {
  const { cameras, openAddCamera } = useStore();
  const [layout, setLayout] = useState<Layout>("4");
  const [focusedId, setFocusedId] = useState<string | null>(cameras[0]?.id ?? null);
  const [cycle, setCycle] = useState(false);
  const [tick, setTick] = useState(0);

  const focused = useMemo(
    () => cameras.find((c) => c.id === focusedId) ?? cameras[0],
    [cameras, focusedId]
  );

  const slots = layout === "1" ? 1 : layout === "4" ? 4 : 9;
  const gridCameras = cameras.slice(0, slots);
  const emptySlots = Math.max(0, slots - gridCameras.length);

  useEffect(() => {
    if (!cycle || layout !== "1" || cameras.length < 2) return;
    const t = setInterval(() => {
      setFocusedId((current) => {
        const idx = cameras.findIndex((c) => c.id === current);
        return cameras[(idx + 1) % cameras.length].id;
      });
      setTick((n) => n + 1);
    }, 12000);
    return () => clearInterval(t);
  }, [cycle, layout, cameras]);

  return (
    <div className="space-y-4">
      <div className="surface flex flex-wrap items-center gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/10 text-teal">
            <Radio size={15} />
          </span>
          <div>
            <p className="text-[13px] font-medium">Observation mode</p>
            <p className="text-[10.5px] text-fg-dim">
              {cameras.filter((c) => c.status === "online").length} streams active · click a tile to focus
            </p>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Segmented<Layout>
            value={layout}
            onChange={(v) => setLayout(v)}
            size="sm"
            options={[
              { value: "1", label: <span className="px-0.5">1</span> },
              { value: "4", label: <Grid2x2 size={13} /> },
              { value: "9", label: <LayoutGrid size={13} /> },
            ]}
          />
          <label className="flex items-center gap-2 rounded-lg border border-line/60 px-2.5 py-1.5">
            <Switch checked={cycle} onChange={setCycle} label="Auto cycle" />
            <span className="text-[11px] text-fg-muted">Auto-cycle</span>
          </label>
          <button
            onClick={() => {
              setFocusedId(cameras[0]?.id ?? null);
              setTick((n) => n + 1);
            }}
            className="btn btn-outline btn-sm"
          >
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      {cameras.length === 0 ? (
        <EmptyState
          icon={<Video size={18} />}
          title="No cameras yet"
          body="Pair a device with its ArchLive QR code and it will show up on this wall."
          action={
            <button onClick={openAddCamera} className="btn btn-primary btn-sm">
              <Plus size={13} /> Add camera
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_292px]">
          <div className="space-y-3">
            {layout === "1" && focused ? (
              <>
                <CameraPlayer key={`${focused.id}-${tick}`} camera={focused} />
                <div className="flex items-center justify-between rounded-xl border border-line/60 bg-panel/50 px-3.5 py-2">
                  <div className="flex items-center gap-2 text-[11.5px] text-fg-muted">
                    <StatusDot status={focused.status} size={6} />
                    <span className="font-medium text-fg">{focused.name}</span>
                    <span className="text-fg-dim">·</span>
                    <span>{focused.location}</span>
                    <span className="text-fg-dim">·</span>
                    <span className="font-mono text-[10.5px]">{focused.resolution} · {focused.fps} fps</span>
                  </div>
                  <Link href={`/cameras/${focused.id}`} className="btn btn-ghost btn-sm">
                    Configure
                  </Link>
                </div>
                <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                  {cameras.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setFocusedId(c.id)}
                      className={`relative w-[148px] shrink-0 overflow-hidden rounded-lg border transition ${
                        c.id === focused.id ? "border-teal/60 ring-1 ring-teal/30" : "border-line/60 hover:border-line"
                      }`}
                    >
                      {c.poster ? (
                        <img src={c.poster} alt="" className="aspect-video w-full object-cover" />
                      ) : (
                        <div className="grid aspect-video w-full place-items-center bg-panel-2 text-fg-dim">
                          <Video size={14} />
                        </div>
                      )}
                      <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/85 to-transparent px-1.5 py-1 text-[9.5px] font-medium text-white">
                        <StatusDot status={c.status} size={5} />
                        <span className="truncate">{c.name}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className={`grid gap-3 ${layout === "4" ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                {gridCameras.map((c) => (
                  <CameraTile
                    key={c.id}
                    camera={c}
                    onSelect={() => {
                      setFocusedId(c.id);
                      setLayout("1");
                    }}
                  />
                ))}
                {Array.from({ length: emptySlots }).map((_, i) => (
                  <button
                    key={`empty-${i}`}
                    onClick={openAddCamera}
                    className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line/70 text-fg-dim transition hover:border-teal/40 hover:text-teal"
                  >
                    <Plus size={18} />
                    <span className="text-[11px]">Add camera to slot {gridCameras.length + i + 1}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-3">
            <section className="surface p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[12.5px] font-semibold">Streams</h3>
                <span className="text-[10px] text-fg-dim">{cameras.length} devices</span>
              </div>
              <div className="space-y-1">
                {cameras.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setFocusedId(c.id);
                      setLayout("1");
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition hover:bg-white/[0.04] ${
                      c.id === focused?.id && layout === "1" ? "bg-teal/[0.07]" : ""
                    }`}
                  >
                    <StatusDot status={c.status} size={6} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] text-fg">{c.name}</span>
                      <span className="block truncate text-[10px] text-fg-dim">
                        {cameraStatusLabel(c)} · {c.resolution}
                      </span>
                    </span>
                    <Square size={11} className="text-fg-dim" />
                  </button>
                ))}
              </div>
            </section>

            <section className="surface p-3.5">
              <h3 className="mb-2.5 text-[12.5px] font-semibold">Bandwidth</h3>
              <div className="space-y-2.5">
                {cameras.slice(0, 4).map((c) => (
                  <div key={c.id}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="truncate text-[10.5px] text-fg-muted">{c.name}</span>
                      <span className="font-mono text-[9.5px] text-fg-dim">
                        {c.status === "offline" ? "0" : (c.bitrateKbps / 1000).toFixed(1)} Mbps
                      </span>
                    </div>
                    <Meter
                      value={c.status === "offline" ? 0 : (c.bitrateKbps / 8192) * 100}
                      tone={c.status === "warning" ? "amber" : "teal"}
                      height={3}
                    />
                  </div>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 border-t border-line/50 pt-2.5 text-[10px] text-fg-dim">
                <Maximize2 size={10} /> Hover a feed for player controls
              </p>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
