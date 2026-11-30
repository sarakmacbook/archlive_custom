"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CornerDownLeft,
  LayoutDashboard,
  Plus,
  QrCode,
  Radio,
  Search,
  Settings,
  ShieldAlert,
  Waves,
} from "lucide-react";
import { useStore } from "@/lib/store";

type Item = {
  id: string;
  label: string;
  sub?: string;
  icon: React.ReactNode;
  run: () => void;
  group: string;
};

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cameras, openAddCamera } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setCursor(0);
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      router.push(href);
      onClose();
    };
    const pages: Item[] = [
      { id: "p-dash", label: "Overview", sub: "Dashboard", icon: <LayoutDashboard size={15} />, run: go("/"), group: "Navigate" },
      { id: "p-live", label: "Live wall", sub: "Multi-camera grid", icon: <Radio size={15} />, run: go("/live"), group: "Navigate" },
      { id: "p-cams", label: "Cameras", sub: "All devices", icon: <Camera size={15} />, run: go("/cameras"), group: "Navigate" },
      { id: "p-events", label: "Events", sub: "Detection history", icon: <ShieldAlert size={15} />, run: go("/events"), group: "Navigate" },
      { id: "p-pair", label: "Pair a device", sub: "QR pairing", icon: <QrCode size={15} />, run: go("/pair"), group: "Navigate" },
      { id: "p-settings", label: "Settings", sub: "Workspace & storage", icon: <Settings size={15} />, run: go("/settings"), group: "Navigate" },
    ];
    const actions: Item[] = [
      {
        id: "a-add",
        label: "Add a camera",
        sub: "Pair by QR or stream URL",
        icon: <Plus size={15} />,
        run: () => {
          onClose();
          setTimeout(openAddCamera, 60);
        },
        group: "Actions",
      },
    ];
    const camItems: Item[] = cameras.map((c) => ({
      id: c.id,
      label: c.name,
      sub: `${c.location} · ${c.status}`,
      icon: <Waves size={15} />,
      run: go(`/cameras/${c.id}`),
      group: "Cameras",
    }));
    return [...actions, ...camItems, ...pages];
  }, [cameras, onClose, openAddCamera, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || (i.sub ?? "").toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  if (!open) return null;

  const groups = filtered.reduce<Record<string, Item[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  let flatIndex = -1;

  return (
    <div className="fixed inset-0 z-[55] flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[3px]" onClick={onClose} aria-hidden="true" />
      <div
        className="surface relative w-full max-w-lg animate-rise overflow-hidden bg-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
      >
        <div className="flex items-center gap-2.5 border-b border-line/70 px-3.5">
          <Search size={15} className="text-fg-dim" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(filtered.length - 1, c + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                filtered[cursor]?.run();
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="Search cameras, pages, actions…"
            className="h-12 flex-1 bg-transparent text-[13.5px] text-fg outline-none placeholder:text-fg-dim"
          />
          <span className="kbd">esc</span>
        </div>
        <div className="max-h-[52vh] overflow-y-auto p-1.5">
          {filtered.length === 0 && (
            <p className="px-3 py-8 text-center text-[12.5px] text-fg-muted">No matches for “{query}”.</p>
          )}
          {Object.entries(groups).map(([group, groupItems]) => (
            <div key={group} className="mb-1">
              <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-dim">{group}</p>
              {groupItems.map((item) => {
                flatIndex += 1;
                const index = flatIndex;
                return (
                  <button
                    key={item.id}
                    onMouseEnter={() => setCursor(index)}
                    onClick={item.run}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                      cursor === index ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-md border border-line/70 bg-bg-soft text-fg-muted">
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-fg">{item.label}</span>
                      {item.sub && <span className="block truncate text-[10.5px] text-fg-dim">{item.sub}</span>}
                    </span>
                    {cursor === index && <CornerDownLeft size={12} className="text-fg-dim" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
