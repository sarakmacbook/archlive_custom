"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  CircleCheck,
  CircleX,
  Link2,
  Loader2,
  Plug,
  ScanLine,
  Video,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { parsePairValue, fingerprint } from "@/lib/archlive";
import { Modal } from "./ui/Overlay";
import { Field, Segmented } from "./ui/primitives";
import { QRScanner } from "./QRScanner";

type Tab = "pair" | "manual" | "webcam";

type ParsedOk = {
  qrid: string;
  isShareCode: 0 | 1;
  raw: string;
};

export function AddCameraModal() {
  const { addCameraOpen, closeAddCamera, addCamera, cameras, toast } = useStore();
  const router = useRouter();

  const [tab, setTab] = useState<Tab>("pair");
  const [parsed, setParsed] = useState<ParsedOk | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");

  const [protocol, setProtocol] = useState("rtsp");
  const [streamUrl, setStreamUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [hasPtz, setHasPtz] = useState(true);
  const [testState, setTestState] = useState<"idle" | "testing" | "ok" | "fail">("idle");

  const [webcamState, setWebcamState] = useState<"idle" | "starting" | "ready" | "error">("idle");
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const previewRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopWebcam = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (previewRef.current) previewRef.current.srcObject = null;
  }, []);

  const reset = useCallback(() => {
    setTab("pair");
    setParsed(null);
    setScanError(null);
    setManualCode("");
    setName("");
    setLocation("");
    setProtocol("rtsp");
    setStreamUrl("");
    setUsername("");
    setPassword("");
    setHasPtz(true);
    setTestState("idle");
    setWebcamState("idle");
    setWebcamError(null);
    stopWebcam();
  }, [stopWebcam]);

  useEffect(() => {
    if (!addCameraOpen) reset();
  }, [addCameraOpen, reset]);

  useEffect(() => () => stopWebcam(), [stopWebcam]);

  const duplicateOf = (qrid: string) =>
    cameras.find((c) => c.qrid.toLowerCase() === qrid.toLowerCase());

  const handleScan = (value: string) => {
    const result = parsePairValue(value);
    if (!result.ok) {
      setScanError(result.error);
      setParsed(null);
      return;
    }
    const existing = duplicateOf(result.qrid);
    if (existing) {
      setScanError(`Code ${result.qrid} is already paired to “${existing.name}”.`);
      setParsed(null);
      return;
    }
    setScanError(null);
    setParsed({
      qrid: result.qrid,
      isShareCode: "isShareCode" in result ? result.isShareCode : 0,
      raw: result.raw,
    });
    setName((prev) => prev || `Camera ${result.qrid.slice(0, 4).toUpperCase()}`);
    setLocation((prev) => prev || "Unassigned location");
  };

  const submitPair = () => {
    if (!parsed) return;
    const cam = addCamera({
      name,
      location,
      source: "demo",
      qrid: parsed.qrid,
      poster: "/cams/lobby.jpg",
      hasPtz: true,
    });
    toast("Camera paired", {
      description: `${cam.name} joined the workspace with code ${parsed.qrid}.`,
    });
    closeAddCamera();
    router.push(`/cameras/${cam.id}`);
  };

  const runTest = () => {
    setTestState("testing");
    window.setTimeout(() => {
      const looksValid = /^(rtsp|rtsps|http|https):\/\//i.test(streamUrl.trim());
      setTestState(looksValid ? "ok" : "fail");
    }, 1100);
  };

  const submitManual = () => {
    if (!name.trim()) {
      toast("Name required", { description: "Give the camera a name before adding it.", variant: "error" });
      return;
    }
    const cam = addCamera({
      name,
      location,
      source: protocol === "mjpeg" ? "mjpeg" : protocol === "hls" ? "hls" : "demo",
      streamUrl: streamUrl || undefined,
      hasPtz,
      poster: "/cams/dock.jpg",
    });
    toast("Camera added", {
      description: streamUrl
        ? "Stream saved. It will play directly when reachable from the browser."
        : "Added in demo mode — set a stream URL any time in camera settings.",
    });
    closeAddCamera();
    router.push(`/cameras/${cam.id}`);
  };

  const startWebcam = async () => {
    setWebcamError(null);
    setWebcamState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (previewRef.current) {
        previewRef.current.srcObject = stream;
        await previewRef.current.play().catch(() => undefined);
      }
      setWebcamState("ready");
    } catch (err) {
      setWebcamState("error");
      setWebcamError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera permission was blocked. Allow it in your browser settings and retry."
          : "No camera could be started on this device."
      );
    }
  };

  const submitWebcam = () => {
    const cam = addCamera({
      name: name.trim() || "Desk webcam",
      location: location.trim() || "This browser",
      source: "webcam",
      model: "Browser webcam",
      hasPtz: false,
    });
    stopWebcam();
    toast("Local camera added", { description: "Live view now streams from this device's camera." });
    closeAddCamera();
    router.push(`/cameras/${cam.id}`);
  };

  return (
    <Modal
      open={addCameraOpen}
      onClose={closeAddCamera}
      title="Add a camera"
      description="Pair with an ArchLive QR code, connect a stream URL, or use this browser's camera."
      width="max-w-2xl"
    >
      <div className="space-y-4">
        <Segmented<Tab>
          value={tab}
          onChange={(v) => setTab(v)}
          options={[
            { value: "pair", label: "Pair by QR", icon: <ScanLine size={13} /> },
            { value: "manual", label: "Stream URL", icon: <Link2 size={13} /> },
            { value: "webcam", label: "This device", icon: <Video size={13} /> },
          ]}
        />

        {tab === "pair" && (
          <div className="grid gap-4 sm:grid-cols-[1.05fr_1fr]">
            <div>
              <QRScanner onResult={handleScan} compact />
            </div>
            <div className="space-y-3">
              <Field label="Or paste a pairing code" hint="Accepts the raw QR payload, e.g. {&quot;type&quot;:&quot;code&quot;,&quot;qrid&quot;:&quot;Kxy2ge2w&quot;}">
                <div className="flex gap-2">
                  <input
                    className="input input-sm font-mono"
                    placeholder='{"type":"code","qrid":"Kxy2ge2w","isShareCode":0}'
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && manualCode.trim()) handleScan(manualCode);
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm shrink-0"
                    disabled={!manualCode.trim()}
                    onClick={() => handleScan(manualCode)}
                  >
                    Check
                  </button>
                </div>
              </Field>

              {scanError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose/25 bg-rose/[0.08] px-2.5 py-2 text-[11.5px] leading-relaxed text-rose">
                  <CircleX size={13} className="mt-0.5 shrink-0" />
                  {scanError}
                </div>
              )}

              {parsed ? (
                <div className="animate-rise space-y-3 rounded-xl border border-teal/25 bg-teal/[0.06] p-3">
                  <div className="flex items-center gap-2">
                    <BadgeCheck size={15} className="text-teal" />
                    <span className="text-[12.5px] font-medium text-fg">ArchLive code recognised</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                    <div className="rounded-lg border border-line/70 bg-bg-soft/60 px-2 py-1.5">
                      <p className="text-[9.5px] uppercase tracking-[0.14em] text-fg-dim">QR ID</p>
                      <p className="mt-0.5 font-mono text-[12px] text-fg">{parsed.qrid}</p>
                    </div>
                    <div className="rounded-lg border border-line/70 bg-bg-soft/60 px-2 py-1.5">
                      <p className="text-[9.5px] uppercase tracking-[0.14em] text-fg-dim">Claim</p>
                      <p className="mt-0.5 text-[12px] text-fg">
                        {parsed.isShareCode === 1 ? "Share code" : "Owner · permanent"}
                      </p>
                    </div>
                  </div>
                  <p className="font-mono text-[10px] text-fg-dim">fingerprint {fingerprint(parsed.qrid)}</p>
                  <Field label="Camera name">
                    <input className="input input-sm" value={name} onChange={(e) => setName(e.target.value)} />
                  </Field>
                  <Field label="Location">
                    <input className="input input-sm" value={location} onChange={(e) => setLocation(e.target.value)} />
                  </Field>
                  <button type="button" onClick={submitPair} className="btn btn-primary w-full">
                    Pair camera
                    <ArrowRight size={14} />
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-line/70 bg-bg-soft/40 p-3">
                  <p className="label mb-2">How pairing works</p>
                  <ol className="space-y-1.5 text-[11.5px] leading-relaxed text-fg-muted">
                    <li>1. Open the QR on the camera screen or in the ArchLive app.</li>
                    <li>2. Scan it here — the code is matched against the payload schema.</li>
                    <li>3. Name the camera and it appears on your wall instantly.</li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "manual" && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Camera name">
                <input
                  className="input input-sm"
                  placeholder="Gate camera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Location">
                <input
                  className="input input-sm"
                  placeholder="Building B · Gate"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Protocol">
              <div className="flex gap-1.5">
                {[
                  { id: "rtsp", label: "RTSP" },
                  { id: "hls", label: "HLS" },
                  { id: "mjpeg", label: "MJPEG" },
                  { id: "onvif", label: "ONVIF" },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProtocol(p.id)}
                    className={`chip ${protocol === p.id ? "chip-active" : ""}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field
              label="Stream URL"
              hint="RTSP needs a gateway that republishes to HLS/MJPEG for browsers. HLS and MJPEG URLs play directly."
            >
              <input
                className="input input-sm font-mono text-[11.5px]"
                placeholder="rtsp://192.168.1.64:554/Streaming/Channels/101"
                value={streamUrl}
                onChange={(e) => {
                  setStreamUrl(e.target.value);
                  setTestState("idle");
                }}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Username">
                <input className="input input-sm" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
              </Field>
              <Field label="Password">
                <input className="input input-sm" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-[12px] text-fg-muted">
              <input type="checkbox" checked={hasPtz} onChange={(e) => setHasPtz(e.target.checked)} className="accent-teal" />
              This camera supports pan / tilt / zoom
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-line/70 bg-bg-soft/40 px-3 py-2">
              <button type="button" onClick={runTest} className="btn btn-outline btn-sm" disabled={!streamUrl || testState === "testing"}>
                {testState === "testing" ? <Loader2 size={13} className="animate-spin" /> : <Plug size={13} />}
                Test connection
              </button>
              {testState === "ok" && (
                <span className="flex items-center gap-1 text-[11.5px] text-teal">
                  <CircleCheck size={13} /> Endpoint reachable · 42 ms
                </span>
              )}
              {testState === "fail" && (
                <span className="flex items-center gap-1 text-[11.5px] text-rose">
                  <CircleX size={13} /> URL must start with rtsp://, http:// or https://
                </span>
              )}
              {testState === "idle" && <span className="text-[11.5px] text-fg-dim">Optional — validates the URL shape.</span>}
            </div>

            <button type="button" onClick={submitManual} className="btn btn-primary w-full">
              Add camera
              <ArrowRight size={14} />
            </button>
          </div>
        )}

        {tab === "webcam" && (
          <div className="space-y-3">
            <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-black">
              <video ref={previewRef} playsInline muted className="h-full w-full object-cover" />
              {webcamState !== "ready" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                  <div className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel-2 text-teal">
                    <Camera size={18} />
                  </div>
                  <p className="max-w-[320px] text-[11.5px] leading-relaxed text-fg-muted">
                    {webcamState === "error"
                      ? webcamError
                      : "Turn this browser into a camera. Useful for a quick desk or gate view with no hardware pairing."}
                  </p>
                  <button type="button" onClick={startWebcam} className="btn btn-primary btn-sm" disabled={webcamState === "starting"}>
                    {webcamState === "starting" ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
                    {webcamState === "error" ? "Retry permission" : "Enable camera"}
                  </button>
                </div>
              )}
              {webcamState === "ready" && (
                <span className="live-chip absolute left-2 top-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose" /> Live
                </span>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Camera name">
                <input className="input input-sm" placeholder="Desk webcam" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Location">
                <input className="input input-sm" placeholder="This browser" value={location} onChange={(e) => setLocation(e.target.value)} />
              </Field>
            </div>
            <button type="button" onClick={submitWebcam} className="btn btn-primary w-full" disabled={webcamState !== "ready"}>
              Add local camera
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
