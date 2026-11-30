"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  Activity,
  Camera,
  CameraDraft,
  CameraEvent,
  Settings,
  Toast,
  ToastVariant,
} from "./types";
import { seedActivity, seedCameras, seedEvents, seedSettings } from "./seed";
import { randomQrid, sendBridgeCommand, type BridgeCommand } from "./archlive";

const STORAGE_KEY = "archlive.console.v1";

type Persisted = {
  cameras: Camera[];
  events: CameraEvent[];
  activity: Activity[];
  settings: Settings;
};

type Store = Persisted & {
  hydrated: boolean;
  toasts: Toast[];
  unread: number;
  addCameraOpen: boolean;
  openAddCamera: () => void;
  closeAddCamera: () => void;
  addCamera: (draft: CameraDraft) => Camera;
  updateCamera: (id: string, patch: Partial<Camera>) => void;
  removeCamera: (id: string) => void;
  disconnectCamera: (id: string) => void;
  addEvent: (event: Omit<CameraEvent, "id">) => void;
  markEventRead: (id: string) => void;
  markAllRead: () => void;
  clearEvents: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetDemo: () => void;
  toast: (title: string, options?: { description?: string; variant?: ToastVariant }) => void;
  dismissToast: (id: string) => void;
  runCommand: (camera: Camera, command: BridgeCommand) => Promise<void>;
};

const StoreContext = createContext<Store | null>(null);

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function freshPersisted(): Persisted {
  return {
    cameras: seedCameras,
    events: seedEvents,
    activity: seedActivity,
    settings: seedSettings,
  };
}

function isPersisted(value: unknown): value is Persisted {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<Persisted>;
  return Array.isArray(v.cameras) && Array.isArray(v.events) && !!v.settings;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(() => freshPersisted());
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [addCameraOpen, setAddCameraOpen] = useState(false);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isPersisted(parsed)) {
          setState({
            cameras: parsed.cameras,
            events: parsed.events,
            activity: parsed.activity ?? seedActivity,
            settings: { ...seedSettings, ...parsed.settings },
          });
        }
      }
    } catch {
      /* corrupted local data — fall back to the seed set */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked */
    }
  }, [state, hydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current[id];
    if (timer) {
      clearTimeout(timer);
      delete timers.current[id];
    }
  }, []);

  const toast = useCallback(
    (title: string, options?: { description?: string; variant?: ToastVariant }) => {
      const id = uid("toast");
      setToasts((prev) => [
        ...prev.slice(-3),
        { id, title, description: options?.description, variant: options?.variant ?? "success" },
      ]);
      timers.current[id] = setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast]
  );

  const pushActivity = useCallback((entry: Omit<Activity, "id">) => {
    setState((s) => ({ ...s, activity: [{ id: uid("ac"), ...entry }, ...s.activity].slice(0, 40) }));
  }, []);

  const addCamera = useCallback(
    (draft: CameraDraft) => {
      const qrid = draft.qrid ?? randomQrid();
      const isWebcam = draft.source === "webcam";
      const camera: Camera = {
        id: uid("cam"),
        name: draft.name.trim() || "New camera",
        location: draft.location.trim() || "Unassigned location",
        qrid,
        status: "online",
        source: draft.source,
        streamUrl: draft.streamUrl,
        poster: draft.poster ?? (draft.source === "demo" ? "/cams/dock.jpg" : ""),
        model: draft.model ?? (isWebcam ? "Browser webcam" : "ArchLive C300 Dome"),
        firmware: "4.8.2",
        ip: `192.168.1.${120 + Math.floor(Math.random() * 60)}`,
        resolution: isWebcam ? "720p" : "2K",
        fps: isWebcam ? 30 : 25,
        bitrateKbps: isWebcam ? 1536 : 4096,
        latencyMs: isWebcam ? 12 : 64,
        hasPtz: draft.hasPtz ?? false,
        recording: !isWebcam,
        motionDetection: true,
        nightVision: !isWebcam,
        audio: true,
        sensitivity: 70,
        retentionDays: 14,
        storageUsedGb: 0,
        storageTotalGb: 500,
        uptimePct: 100,
        signal: 94,
        zones: Array.from({ length: 12 }, (_, i) => i >= 4 && i <= 7),
        addedAt: new Date().toISOString(),
      };
      setState((s) => ({
        ...s,
        cameras: [camera, ...s.cameras],
        activity: [
          {
            id: uid("ac"),
            kind: "pair" as const,
            text: `${camera.name} paired via code ${qrid}`,
            at: camera.addedAt,
            cameraId: camera.id,
          },
          ...s.activity,
        ].slice(0, 40),
      }));
      return camera;
    },
    []
  );

  const updateCamera = useCallback((id: string, patch: Partial<Camera>) => {
    setState((s) => ({
      ...s,
      cameras: s.cameras.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const removeCamera = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      cameras: s.cameras.filter((c) => c.id !== id),
      events: s.events.filter((e) => e.cameraId !== id),
      activity: s.activity.filter((a) => a.cameraId !== id),
    }));
  }, []);

  const disconnectCamera = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      cameras: s.cameras.map((c) =>
        c.id === id
          ? { ...c, status: "offline", recording: false, signal: 0, latencyMs: 0 }
          : c
      ),
    }));
  }, []);

  const addEvent = useCallback((event: Omit<CameraEvent, "id">) => {
    setState((s) => ({
      ...s,
      events: [{ id: uid("ev"), ...event }, ...s.events],
      cameras: s.cameras.map((c) =>
        c.id === event.cameraId ? { ...c, lastEventAt: event.at } : c
      ),
    }));
  }, []);

  const markEventRead = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      events: s.events.map((e) => (e.id === id ? { ...e, viewed: true } : e)),
    }));
  }, []);

  const markAllRead = useCallback(() => {
    setState((s) => ({ ...s, events: s.events.map((e) => ({ ...e, viewed: true })) }));
  }, []);

  const clearEvents = useCallback(() => {
    setState((s) => ({ ...s, events: [] }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const resetDemo = useCallback(() => {
    const fresh = freshPersisted();
    setState(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      /* ignore */
    }
  }, []);

  const runCommand = useCallback(
    async (camera: Camera, command: BridgeCommand) => {
      const result = await sendBridgeCommand(
        state.settings.bridgeUrl,
        camera.id,
        command,
        state.settings.bridgeToken
      );
      toast(result.live ? "Command sent" : "Simulated in demo mode", {
        description: result.live ? `${camera.name} · ${command.action}` : result.message,
        variant: result.live ? "success" : "info",
      });
    },
    [state.settings.bridgeUrl, state.settings.bridgeToken, toast]
  );

  const unread = useMemo(() => state.events.filter((e) => !e.viewed).length, [state.events]);

  const openAddCamera = useCallback(() => setAddCameraOpen(true), []);
  const closeAddCamera = useCallback(() => setAddCameraOpen(false), []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      hydrated,
      toasts,
      unread,
      addCameraOpen,
      openAddCamera,
      closeAddCamera,
      addCamera,
      updateCamera,
      removeCamera,
      disconnectCamera,
      addEvent,
      markEventRead,
      markAllRead,
      clearEvents,
      updateSettings,
      resetDemo,
      toast,
      dismissToast,
      runCommand,
    }),
    [
      state,
      hydrated,
      toasts,
      unread,
      addCameraOpen,
      openAddCamera,
      closeAddCamera,
      addCamera,
      updateCamera,
      removeCamera,
      disconnectCamera,
      addEvent,
      markEventRead,
      markAllRead,
      clearEvents,
      updateSettings,
      resetDemo,
      toast,
      dismissToast,
      runCommand,
    ]
  );

  // keep unused pushActivity referenced for future extension
  void pushActivity;

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

export function useCamera(id: string) {
  const { cameras } = useStore();
  return cameras.find((c) => c.id === id);
}

export function cameraName(cameras: Camera[], id: string) {
  return cameras.find((c) => c.id === id)?.name ?? "Unknown camera";
}
