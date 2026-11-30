"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera as CameraIcon,
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Camera } from "@/lib/types";
import { useStore } from "@/lib/store";
import { clockSeconds } from "@/lib/format";
import { LiveStamp } from "./LiveStamp";

export function CameraPlayer({ camera, className = "" }: { camera: Camera; className?: string }) {
  const { toast } = useStore();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [quality, setQuality] = useState<"auto" | "high" | "low">("auto");
  const [fullscreen, setFullscreen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(() => new Date());

  const isDemo = camera.source === "demo" || (!camera.streamUrl && camera.source !== "webcam");
  const isWebcam = camera.source === "webcam";
  const offline = camera.status === "offline";

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Webcam source
  useEffect(() => {
    if (!isWebcam) return;
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Media devices unavailable in this browser.");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch (err) {
        setError(
          err instanceof DOMException && err.name === "NotAllowedError"
            ? "Camera permission denied. Allow access in your browser to view this source."
            : err instanceof Error
              ? err.message
              : "Could not open the browser camera."
        );
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWebcam, retry]);

  // HLS / native video source
  useEffect(() => {
    if (isWebcam || isDemo || offline) return;
    const video = videoRef.current;
    const url = camera.streamUrl;
    if (!video || !url) return;

    if (camera.source === "mjpeg") return; // rendered as <img>

    let hls: { destroy: () => void } | null = null;
    let cancelled = false;
    setError(null);

    (async () => {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = url;
        video.play().catch(() => undefined);
        return;
      }
      try {
        const mod = await import("hls.js");
        const Hls = mod.default;
        if (cancelled) return;
        if (!Hls.isSupported()) {
          setError("HLS playback is not supported in this browser.");
          return;
        }
        const instance = new Hls({ lowLatencyMode: true });
        instance.loadSource(url);
        instance.attachMedia(video);
        instance.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) setError("Stream unreachable — check the URL and gateway.");
        });
        hls = instance;
      } catch {
        setError("Could not load the HLS playback engine.");
      }
    })();

    return () => {
      cancelled = true;
      hls?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera.streamUrl, camera.source, isWebcam, isDemo, offline, retry]);

  const snapshot = useCallback(() => {
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    const drawFromVideo = Boolean(video && video.videoWidth);
    if (drawFromVideo) {
      canvas.width = video!.videoWidth;
      canvas.height = video!.videoHeight;
      canvas.getContext("2d")?.drawImage(video!, 0, 0);
    } else if (camera.poster) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d")?.drawImage(img, 0, 0);
        finishSnapshot(canvas);
      };
      img.src = camera.poster;
      return;
    } else {
      toast("Nothing to capture", { description: "This camera has no active frame.", variant: "info" });
      return;
    }
    finishSnapshot(canvas);

    function finishSnapshot(c: HTMLCanvasElement) {
      try {
        const data = c.toDataURL("image/png");
        const a = document.createElement("a");
        const stamp = clockSeconds(new Date()).replace(/:/g, "-");
        a.href = data;
        a.download = `${camera.name.replace(/\s+/g, "-").toLowerCase()}-${stamp}.png`;
        a.click();
        toast("Snapshot saved", { description: "Frame downloaded to your device." });
      } catch {
        toast("Snapshot blocked", { description: "The stream is cross-origin protected.", variant: "error" });
      }
    }
  }, [camera.name, camera.poster, toast]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await containerRef.current?.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      /* ignore */
    }
  };

  const pauseOverlay = !playing;

  return (
    <div
      ref={containerRef}
      className={`group/player relative overflow-hidden rounded-xl border border-line/70 bg-black ${className}`}
      style={{ boxShadow: "0 1px 0 rgba(255,255,255,.05) inset, 0 40px 80px -50px rgba(0,0,0,1)" }}
    >
      <div className="feed-grain relative aspect-video w-full overflow-hidden bg-[#050c13]">
        {/* DEMO / POSTER */}
        {isDemo && (
          <img
            src={camera.poster || "/cams/lobby.jpg"}
            alt={`${camera.name} live view`}
            className={`h-full w-full object-cover ${offline ? "opacity-30 saturate-50" : ""}`}
            style={{
              animation: offline ? undefined : "drift 26s ease-in-out infinite alternate",
              animationPlayState: playing ? "running" : "paused",
            }}
          />
        )}

        {/* WEBCAM / HLS video */}
        {!isDemo && camera.source !== "mjpeg" && (
          <video
            ref={videoRef}
            playsInline
            muted={muted}
            className="h-full w-full object-cover"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onClick={() => {
              const v = videoRef.current;
              if (!v) return;
              if (v.paused) void v.play();
              else v.pause();
            }}
          />
        )}

        {/* MJPEG */}
        {camera.source === "mjpeg" && camera.streamUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={camera.streamUrl} alt={`${camera.name} MJPEG stream`} className="h-full w-full object-cover" />
        )}

        {/* scanline + vignette for demo realism */}
        {isDemo && !offline && playing && (
          <div className="pointer-events-none absolute inset-0 z-[3] overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-24 animate-scan bg-gradient-to-b from-teal/[0.07] to-transparent" />
          </div>
        )}

        {/* top HUD */}
        <div className="absolute inset-x-0 top-0 z-[4] flex items-start justify-between gap-2 bg-gradient-to-b from-black/60 to-transparent p-2.5">
          <div className="flex items-center gap-1.5">
            <span className="live-chip">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  offline ? "bg-slate-500" : camera.status === "warning" ? "bg-amber" : "animate-blink bg-rose"
                }`}
              />
              {offline ? "No signal" : camera.recording ? "Rec" : "Live"}
            </span>
            <span className="rounded-md bg-black/55 px-1.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-white/70 backdrop-blur-sm">
              {camera.resolution} · {quality === "low" ? "SD" : quality === "high" ? "HD+" : "Auto"}
            </span>
          </div>
          <div className="rounded-md bg-black/55 px-1.5 py-1 backdrop-blur-sm">
            <LiveStamp date />
          </div>
        </div>

        {/* camera label */}
        <div className="absolute left-2.5 top-12 z-[4]">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
            CAM · {camera.id.replace("cam_", "").toUpperCase()} · {camera.ip}
          </p>
        </div>

        {/* error / offline / paused */}
        {error && (
          <div className="absolute inset-0 z-[5] flex flex-col items-center justify-center gap-3 bg-black/80 px-6 text-center backdrop-blur-sm">
            <VideoOff size={22} className="text-fg-muted" />
            <p className="max-w-sm text-[12px] leading-relaxed text-fg-muted">{error}</p>
            <button onClick={() => setRetry((r) => r + 1)} className="btn btn-outline btn-sm">
              <RotateCcw size={12} /> Retry
            </button>
          </div>
        )}

        {offline && !error && (
          <div className="absolute inset-0 z-[5] flex flex-col items-center justify-center gap-3 bg-black/65 px-6 text-center backdrop-blur-[2px]">
            <VideoOff size={24} className="text-fg-muted" />
            <div>
              <p className="text-[13px] font-medium text-fg">Camera is offline</p>
              <p className="mt-1 max-w-xs text-[11.5px] leading-relaxed text-fg-muted">
                Last frame held from cache. The device stopped responding on the LAN — check power and network.
              </p>
            </div>
            <button
              onClick={() => toast("Reconnect requested", { description: "Wake-on-LAN packet queued for this camera.", variant: "info" })}
              className="btn btn-outline btn-sm"
            >
              <RotateCcw size={12} /> Request reconnect
            </button>
          </div>
        )}

        {pauseOverlay && !offline && !error && !isDemo && (
          <div className="pointer-events-none absolute inset-0 z-[5] grid place-items-center bg-black/35">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-black/60 text-white backdrop-blur-sm">
              <Play size={22} className="ml-0.5" />
            </span>
          </div>
        )}

        {/* control bar */}
        <div className="absolute inset-x-0 bottom-0 z-[4] flex items-center gap-1 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2 pb-1.5 pt-8 opacity-100 transition sm:opacity-0 sm:group-hover/player:opacity-100">
          <button
            onClick={() => {
              const v = videoRef.current;
              if (v) {
                if (v.paused) void v.play();
                else v.pause();
              } else {
                setPlaying((p) => !p);
              }
            }}
            className="rounded-md p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (videoRef.current) videoRef.current.muted = next;
              if (!next) toast("Audio unmuted", { description: "Camera microphone feed is live.", variant: "info" });
            }}
            className="rounded-md p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button
            onClick={snapshot}
            className="rounded-md p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
            aria-label="Capture snapshot"
          >
            <CameraIcon size={14} />
          </button>

          <span className="ml-1 flex items-center gap-1.5 text-[10px] text-white/50">
            <span className={`h-1 w-1 rounded-full ${camera.status === "online" ? "bg-teal" : "bg-amber"}`} />
            {camera.source === "webcam" ? "Browser camera" : camera.source === "hls" ? "HLS" : camera.source === "mjpeg" ? "MJPEG" : "Demo source"}
            <span className="text-white/30">·</span>
            {camera.latencyMs ? `${camera.latencyMs} ms` : "—"}
          </span>

          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={() => setQuality((q) => (q === "auto" ? "high" : q === "high" ? "low" : "auto"))}
              className="rounded-md px-1.5 py-1 text-[10px] font-semibold uppercase text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              {quality === "auto" ? "Auto" : quality === "high" ? "HD+" : "SD"}
            </button>
            <button
              onClick={snapshot}
              className="hidden rounded-md p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white sm:block"
              aria-label="Download snapshot"
            >
              <Download size={14} />
            </button>
            <button
              onClick={toggleFullscreen}
              className="rounded-md p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
              aria-label="Toggle fullscreen"
            >
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>

        {/* corner brackets */}
        <span className="pointer-events-none absolute inset-0 z-[3] rounded-xl ring-1 ring-inset ring-white/[0.06]" />
      </div>
      <span className="sr-only">{`${camera.name} at ${clockSeconds(now)}`}</span>
    </div>
  );
}
