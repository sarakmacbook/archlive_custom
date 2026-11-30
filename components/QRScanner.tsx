"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, Loader2, RefreshCw, ScanLine } from "lucide-react";

type Status = "idle" | "starting" | "scanning" | "found" | "error";

export function QRScanner({
  onResult,
  onError,
  autoStart = false,
  compact = false,
}: {
  onResult: (value: string) => void;
  onError?: (message: string) => void;
  autoStart?: boolean;
  compact?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef(0);
  const foundRef = useRef(false);

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth) {
      const now = performance.now();
      if (now - lastScanRef.current > 180) {
        lastScanRef.current = now;
        const w = 480;
        const h = Math.round((video.videoHeight / video.videoWidth) * w);
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const image = ctx.getImageData(0, 0, w, h);
          const result = jsQR(image.data, image.width, image.height, {
            inversionAttempts: "dontInvert",
          });
          if (result?.data && !foundRef.current) {
            foundRef.current = true;
            setStatus("found");
            onResult(result.data);
            stop();
            return;
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [onResult, stop]);

  const start = useCallback(async () => {
    setError(null);
    setStatus("starting");
    foundRef.current = false;
    stop();
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("This browser does not expose media devices.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setStatus("scanning");
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      const message =
        err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "SecurityError")
          ? "Camera access was blocked. Allow camera permission in your browser, or paste the pairing code instead."
          : err instanceof Error
            ? err.message
            : "Could not start the camera.";
      setError(message);
      setStatus("error");
      onError?.(message);
    }
  }, [facing, onError, stop, tick]);

  useEffect(() => {
    if (autoStart) void start();
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchCamera = async () => {
    const next = facing === "environment" ? "user" : "environment";
    setFacing(next);
    stop();
    setStatus("idle");
    foundRef.current = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: next, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setStatus("scanning");
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setStatus("idle");
    }
  };

  const active = status === "scanning" || status === "starting" || status === "found";

  return (
    <div className="space-y-2.5">
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-line bg-black ${compact ? "aspect-[4/3]" : "aspect-video"}`}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover transition-opacity duration-300 ${active ? "opacity-100" : "opacity-0"}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* targeting frame */}
        {active && (
          <>
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="relative h-[62%] w-[62%]">
                {["tl", "tr", "bl", "br"].map((pos) => (
                  <span
                    key={pos}
                    className={`absolute h-7 w-7 border-teal ${
                      pos === "tl"
                        ? "left-0 top-0 border-l-2 border-t-2 rounded-tl-md"
                        : pos === "tr"
                          ? "right-0 top-0 border-r-2 border-t-2 rounded-tr-md"
                          : pos === "bl"
                            ? "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-md"
                            : "bottom-0 right-0 border-b-2 border-r-2 rounded-br-md"
                    }`}
                  />
                ))}
                {status === "scanning" && (
                  <span className="absolute inset-x-0 top-0 h-[2px] animate-sweep bg-teal/80 shadow-[0_0_18px_2px_rgba(45,212,191,.6)]" />
                )}
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-3 py-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-white/80">
                {status === "starting" ? <Loader2 size={12} className="animate-spin" /> : <ScanLine size={12} />}
                {status === "starting" ? "Starting camera…" : status === "found" ? "Code captured" : "Point at the ArchLive QR code"}
              </span>
              <button
                type="button"
                onClick={switchCamera}
                className="pointer-events-auto rounded-md bg-white/10 p-1.5 text-white/80 transition hover:bg-white/20"
                aria-label="Switch camera"
              >
                <RefreshCw size={12} />
              </button>
            </div>
          </>
        )}

        {!active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-panel-2 text-teal">
              {status === "error" ? <CameraOff size={20} /> : <Camera size={20} />}
            </div>
            <div>
              <p className="text-[13px] font-medium text-fg">
                {status === "error" ? "Camera unavailable" : "Scan the device QR code"}
              </p>
              <p className="mx-auto mt-1 max-w-[300px] text-[11.5px] leading-relaxed text-fg-muted">
                {status === "error"
                  ? error
                  : "Hold the camera QR in view. The code is read locally in your browser and never uploaded."}
              </p>
            </div>
            <button type="button" onClick={start} className="btn btn-primary btn-sm">
              <Camera size={13} />
              {status === "error" ? "Try again" : "Start scanner"}
            </button>
          </div>
        )}
      </div>
      <p className="text-[10.5px] leading-relaxed text-fg-dim">
        Frames are decoded in-browser with jsQR (getUserMedia + canvas). No frames leave this device.
      </p>
    </div>
  );
}
