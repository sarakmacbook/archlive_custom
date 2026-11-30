"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Bell,
  Camera,
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  Menu,
  Plus,
  QrCode,
  Radio,
  Search,
  Settings,
  ShieldAlert,
  X,
  Zap,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { clockSeconds, dateLong, timeAgo } from "@/lib/format";
import { Logo } from "./Logo";
import { CommandPalette } from "./CommandPalette";
import { AddCameraModal } from "./AddCameraModal";
import { Toasts } from "./ui/Toasts";
import { Meter, StatusDot } from "./ui/primitives";

const NAV = [
  {
    section: "Monitor",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/live", label: "Live wall", icon: Radio },
      { href: "/events", label: "Events", icon: ShieldAlert, badge: "unread" as const },
    ],
  },
  {
    section: "Manage",
    items: [
      { href: "/cameras", label: "Cameras", icon: Camera, badge: "cameras" as const },
      { href: "/pair", label: "Pair a device", icon: QrCode },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

function pageMeta(pathname: string) {
  if (pathname === "/") return { title: "Overview", sub: "Security operations at a glance" };
  if (pathname === "/live") return { title: "Live wall", sub: "Multi-camera monitoring" };
  if (pathname === "/cameras") return { title: "Cameras", sub: "Devices in this workspace" };
  if (pathname.startsWith("/cameras/")) return { title: "Camera detail", sub: "Live view & configuration" };
  if (pathname === "/events") return { title: "Events", sub: "Detections and system notices" };
  if (pathname === "/pair") return { title: "Pair a device", sub: "QR pairing & share codes" };
  if (pathname === "/settings") return { title: "Settings", sub: "Workspace, storage & integrations" };
  return { title: "ArchLive", sub: "" };
}

export function AppShell({ children }: { children: ReactNode }) {
  const { hydrated, cameras, events, unread, openAddCamera, markAllRead, settings } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const bellRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  const meta = pageMeta(pathname);
  const online = cameras.filter((c) => c.status === "online").length;
  const totalStorage = cameras.reduce((a, c) => a + c.storageTotalGb, 0);
  const usedStorage = cameras.reduce((a, c) => a + c.storageUsedGb, 0);
  const storagePct = totalStorage ? (usedStorage / totalStorage) * 100 : 0;
  const unreadEvents = useMemo(() => events.filter((e) => !e.viewed).slice(0, 5), [events]);

  if (!hydrated) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg">
        <div className="flex flex-col items-center gap-5">
          <Logo size={52} />
          <div className="text-center">
            <p className="text-[15px] font-semibold tracking-tight">ArchLive Console</p>
            <p className="mt-1 text-[11.5px] uppercase tracking-[0.24em] text-fg-dim">Establishing session</p>
          </div>
          <div className="h-[3px] w-40 overflow-hidden rounded-full bg-line">
            <div className="h-full w-1/3 animate-shimmer rounded-full bg-teal bg-[length:200%_100%]" />
          </div>
        </div>
      </div>
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo size={30} />
          <span className="leading-none">
            <span className="block text-[14.5px] font-semibold tracking-[-0.01em]">ArchLive</span>
            <span className="mt-0.5 block text-[8.5px] font-semibold uppercase tracking-[0.22em] text-fg-dim">
              Camera Cloud
            </span>
          </span>
        </Link>
        <button className="btn btn-ghost h-8 w-8 p-0 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
          <X size={16} />
        </button>
      </div>

      <div className="px-3 pb-1 pt-2">
        <button className="flex w-full items-center gap-2.5 rounded-xl border border-line/70 bg-panel/60 px-2.5 py-2 text-left transition hover:border-line">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-cyan/25 to-teal/20 text-[11px] font-bold text-teal">
            {settings.workspace.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-medium">{settings.workspace}</span>
            <span className="block truncate text-[10px] text-fg-dim">{settings.plan}</span>
          </span>
          <ChevronDown size={13} className="text-fg-dim" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3">
        {NAV.map((group) => (
          <div key={group.section} className="mb-5">
            <p className="mb-1.5 px-2 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-fg-dim">
              {group.section}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                const badge =
                  item.badge === "unread" ? unread : item.badge === "cameras" ? cameras.length : 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-item ${active ? "nav-item-active" : ""}`}
                  >
                    <Icon size={15.5} className={active ? "text-teal" : "text-fg-dim"} />
                    <span className="flex-1">{item.label}</span>
                    {badge > 0 && (
                      <span
                        className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold ${
                          item.badge === "unread" ? "bg-teal/15 text-teal" : "bg-white/[0.06] text-fg-muted"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-2.5 px-3 pb-3">
        <div className="rounded-xl border border-line/70 bg-panel/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-dim">Cloud storage</span>
            <Link href="/settings" className="text-[10px] text-teal hover:text-teal-bright">
              Manage
            </Link>
          </div>
          <Meter value={storagePct} tone={storagePct > 85 ? "rose" : "teal"} />
          <p className="mt-2 text-[10.5px] text-fg-muted">
            <span className="font-medium text-fg">{(usedStorage / 1000).toFixed(2)} TB</span> of{" "}
            {(totalStorage / 1000).toFixed(1)} TB used
          </p>
        </div>

        <button
          onClick={openAddCamera}
          className="btn w-full bg-white/[0.04] text-[12.5px] text-fg-muted hover:bg-white/[0.07] hover:text-fg"
        >
          <Plus size={14} />
          Add camera
        </button>

        <div className="flex items-center gap-2.5 rounded-xl px-1 py-1.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-teal to-cyan text-[11px] font-bold text-[#04211f]">
            {settings.owner
              .split(" ")
              .map((p) => p[0])
              .slice(0, 2)
              .join("")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-medium">{settings.owner}</span>
            <span className="flex items-center gap-1 text-[10px] text-fg-dim">
              <Zap size={9} className="text-amber" /> Owner
            </span>
          </span>
          <Link href="/settings" className="btn btn-ghost h-7 w-7 p-0" aria-label="Workspace settings">
            <Settings size={14} />
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg text-fg">
      {/* ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-cyan/[0.055] blur-[130px]" />
        <div className="absolute -right-32 top-1/3 h-[460px] w-[460px] rounded-full bg-teal/[0.045] blur-[140px]" />
        <div className="grid-noise absolute inset-0 opacity-[0.35]" />
      </div>

      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line/60 bg-bg-soft/60 backdrop-blur-xl lg:block">
        {sidebar}
      </aside>

      {/* mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-[272px] animate-rise border-r border-line bg-bg-soft">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/80 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 lg:px-7">
            <button
              className="btn btn-ghost h-9 w-9 p-0 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={17} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em]">{meta.title}</h1>
              <p className="hidden truncate text-[11px] text-fg-dim sm:block">{meta.sub}</p>
            </div>

            <div className="hidden items-center gap-2 rounded-lg border border-line/60 bg-panel/40 px-2.5 py-1.5 xl:flex">
              <StatusDot status="online" size={6} />
              <span className="text-[11px] text-fg-muted">
                <span className="font-medium text-fg">{online}</span>/{cameras.length} cameras online
              </span>
            </div>

            <div className="hidden text-right md:block">
              <p className="font-mono text-[12.5px] leading-none tabular-nums text-fg">{clockSeconds(now)}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-fg-dim">{dateLong(now)}</p>
            </div>

            <button
              onClick={() => setPaletteOpen(true)}
              className="flex h-9 items-center gap-2 rounded-xl border border-line/70 bg-panel/40 px-2.5 text-fg-dim transition hover:border-line hover:text-fg-muted"
              aria-label="Search"
            >
              <Search size={14} />
              <span className="hidden text-[12px] sm:block">Search</span>
              <span className="kbd hidden sm:inline-flex">⌘K</span>
            </button>

            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-line/70 bg-panel/40 text-fg-muted transition hover:text-fg"
                aria-label="Notifications"
              >
                <Bell size={15} />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose px-1 text-[9px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-11 w-[320px] animate-rise overflow-hidden rounded-xl border border-line bg-panel shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)]">
                  <div className="flex items-center justify-between border-b border-line/70 px-3.5 py-2.5">
                    <p className="text-[12px] font-medium">Notifications</p>
                    <button
                      onClick={() => {
                        markAllRead();
                      }}
                      className="text-[10.5px] text-teal hover:text-teal-bright"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto">
                    {unreadEvents.length === 0 && (
                      <p className="px-3.5 py-8 text-center text-[11.5px] text-fg-muted">
                        You&apos;re all caught up.
                      </p>
                    )}
                    {unreadEvents.map((e) => {
                      const cam = cameras.find((c) => c.id === e.cameraId);
                      return (
                        <button
                          key={e.id}
                          onClick={() => {
                            setBellOpen(false);
                            router.push(`/cameras/${e.cameraId}?tab=recordings`);
                          }}
                          className="flex w-full items-start gap-2.5 border-b border-line/40 px-3.5 py-2.5 text-left transition last:border-0 hover:bg-white/[0.03]"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11.5px] text-fg">
                              {cam?.name ?? "Camera"} · {e.type} detected
                            </span>
                            <span className="block text-[10px] text-fg-dim">{timeAgo(e.at)}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <Link
                    href="/events"
                    onClick={() => setBellOpen(false)}
                    className="flex items-center justify-center gap-1 border-t border-line/70 py-2 text-[11px] text-fg-muted hover:text-fg"
                  >
                    Open event log <ExternalLink size={11} />
                  </Link>
                </div>
              )}
            </div>

            <button
              onClick={openAddCamera}
              className="btn btn-primary btn-sm hidden sm:inline-flex"
            >
              <Plus size={14} />
              Add camera
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1520px] px-4 pb-16 pt-5 lg:px-7">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <AddCameraModal />
      <Toasts />
    </div>
  );
}
