"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleX,
  Copy,
  Download,
  Info,
  KeyRound,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { QRScanner } from "@/components/QRScanner";
import { EmptyState, Field, Pill, StatusDot } from "@/components/ui/primitives";
import { encodePairPayload, fingerprint, parsePairValue, randomQrid } from "@/lib/archlive";
import { timeAgo } from "@/lib/format";

type Validity = "permanent" | "15m" | "1h";

const VALIDITY_LABEL: Record<Validity, string> = {
  permanent: "Permanent",
  "15m": "15 minutes",
  "1h": "1 hour",
};

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f4c73"/><stop offset="1" stop-color="#072a44"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#8beff8"/><stop offset="1" stop-color="#18c3d8"/></linearGradient></defs><rect width="48" height="48" rx="11" fill="url(#a)"/><path d="M18.6 13.4a11.9 11.9 0 1 1 0 21.2" fill="none" stroke="url(#b)" stroke-width="5.4" stroke-linecap="round"/><circle cx="17.4" cy="15.6" r="2.7" fill="#ffcf4d"/></svg>`;
const LOGO_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LOGO_SVG)}`;

export default function PairPage() {
  const { cameras, addCamera, toast } = useStore();
  const router = useRouter();
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);

  const [qrid, setQrid] = useState(() => randomQrid());
  const [validity, setValidity] = useState<Validity>("permanent");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [label, setLabel] = useState("S");
  const [copied, setCopied] = useState(false);

  const [scanValue, setScanValue] = useState("");
  const [incoming, setIncoming] = useState<{ qrid: string; isShareCode: 0 | 1 } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [pairName, setPairName] = useState("");
  const [pairLocation, setPairLocation] = useState("");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const payload = useMemo(() => encodePairPayload(qrid, validity === "permanent" ? 0 : 1), [qrid, validity]);
  const expired = Boolean(expiresAt && now > expiresAt);
  const remaining = expiresAt ? Math.max(0, Math.floor((expiresAt - now) / 1000)) : 0;

  const applyValidity = (next: Validity) => {
    setValidity(next);
    setExpiresAt(next === "permanent" ? null : Date.now() + (next === "15m" ? 15 : 60) * 60_000);
  };

  const regenerate = () => {
    setQrid(randomQrid());
    setExpiresAt(validity === "permanent" ? null : Date.now() + (validity === "15m" ? 15 : 60) * 60_000);
    toast("New pairing code", { description: "Previous code is no longer valid for this workspace." });
  };

  const copy = async (text: string, message = "Copied") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
      toast(message, { description: text.length > 48 ? `${text.slice(0, 48)}…` : text });
    } catch {
      toast("Copy blocked", { description: "Your browser denied clipboard access.", variant: "error" });
    }
  };

  const downloadQr = () => {
    const canvas = canvasWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `archlive-pair-${qrid}.png`;
    a.click();
    toast("QR downloaded", { description: "Share it however you like — the code is the credential." });
  };

  const handleScan = (value: string) => {
    const result = parsePairValue(value);
    if (!result.ok) {
      setScanError(result.error);
      setIncoming(null);
      return;
    }
    const existing = cameras.find((c) => c.qrid.toLowerCase() === result.qrid.toLowerCase());
    if (existing) {
      setScanError(`Code ${result.qrid} is already paired to “${existing.name}”.`);
      setIncoming(null);
      return;
    }
    setScanError(null);
    setIncoming({
      qrid: result.qrid,
      isShareCode: "isShareCode" in result ? result.isShareCode : 0,
    });
    setPairName(`Camera ${result.qrid.slice(0, 4).toUpperCase()}`);
    setPairLocation("Unassigned location");
  };

  const pairIncoming = () => {
    if (!incoming) return;
    const cam = addCamera({
      name: pairName,
      location: pairLocation,
      source: "demo",
      qrid: incoming.qrid,
      poster: "/cams/entrance.jpg",
      hasPtz: true,
    });
    toast("Camera paired", { description: `${cam.name} is now live on your wall.` });
    router.push(`/cameras/${cam.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Pairing studio</h2>
          <p className="mt-1 text-[12px] text-fg-muted">
            Show a code to the ArchLive app, or scan the QR shown on the camera itself.
          </p>
        </div>
        <Pill tone="teal">
          <ShieldCheck size={11} /> End-to-end pairing
        </Pill>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        {/* QR CARD */}
        <section className="surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-[12.5px] font-semibold">
              <QrCode size={14} className="text-teal" /> Device pairing code
            </h3>
            <button onClick={regenerate} className="btn btn-ghost btn-sm">
              <RefreshCw size={12} /> Regenerate
            </button>
          </div>

          <div className="rounded-2xl bg-white p-5 text-center text-[#0b1220] shadow-[0_30px_70px_-30px_rgba(0,0,0,.85)]">
            <p className="text-[19px] font-medium tracking-[-0.01em]">{label || "S"}</p>

            <div ref={canvasWrapRef} className="relative mx-auto my-4 w-fit">
              <div className={expired ? "opacity-25" : ""}>
                <QRCodeCanvas
                  value={payload}
                  size={432}
                  style={{ width: 216, height: 216 }}
                  level="H"
                  marginSize={0}
                  bgColor="#ffffff"
                  fgColor="#0b0f14"
                  imageSettings={{
                    src: LOGO_URI,
                    height: 46,
                    width: 46,
                    excavate: true,
                  }}
                />
              </div>
              {expired && (
                <span className="absolute inset-0 grid place-items-center">
                  <span className="rounded-md bg-[#0b1220] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                    Code expired
                  </span>
                </span>
              )}
            </div>

            <p className="mx-auto max-w-[240px] text-[12.5px] leading-relaxed text-[#6b7684]">
              Please scan QR code using ArchLive
            </p>
            <p className="mt-3 text-[12.5px] text-[#0b1220]">
              Validity Period: <span className="font-medium">{VALIDITY_LABEL[validity]}</span>
            </p>
            {validity !== "permanent" && !expired && (
              <p className="mt-1 font-mono text-[10px] text-[#8a94a1]">
                expires in {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(["permanent", "15m", "1h"] as Validity[]).map((v) => (
              <button
                key={v}
                onClick={() => applyValidity(v)}
                className={`chip ${validity === v ? "chip-active" : ""}`}
              >
                {v === "permanent" ? <ShieldCheck size={11} /> : <Timer size={11} />}
                {VALIDITY_LABEL[v]}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2">
            <Field label="Label on the QR">
              <input
                className="input input-sm"
                maxLength={12}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="S"
              />
            </Field>

            <div className="flex items-center gap-2 rounded-lg border border-line/70 bg-bg-soft/60 px-2.5 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-[9px] uppercase tracking-[0.14em] text-fg-dim">QR ID</p>
                <p className="truncate font-mono text-[12px] text-fg">{qrid}</p>
              </div>
              <button onClick={() => copy(qrid, "QR ID copied")} className="btn btn-ghost btn-sm">
                {copied ? <Check size={12} className="text-teal" /> : <Copy size={12} />}
              </button>
              <button onClick={downloadQr} className="btn btn-ghost btn-sm" aria-label="Download QR">
                <Download size={12} />
              </button>
            </div>

            <p className="px-1 font-mono text-[9.5px] leading-relaxed text-fg-dim">
              fp {fingerprint(qrid)} · isShareCode {validity === "permanent" ? 0 : 1}
            </p>
          </div>

          <details className="mt-3 rounded-lg border border-line/60 bg-bg-soft/40 px-3 py-2">
            <summary className="cursor-pointer text-[11px] text-fg-muted">Payload sent to the app</summary>
            <pre className="mt-2 overflow-x-auto rounded bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-teal/90">
{payload}
            </pre>
            <p className="mt-2 text-[10px] leading-relaxed text-fg-dim">
              Matches the schema ArchLive cameras emit. <code className="text-fg-muted">isShareCode:1</code> marks a
              temporary share link, <code className="text-fg-muted">0</code> the owner&apos;s permanent code.
            </p>
          </details>
        </section>

        {/* SCANNER */}
        <div className="space-y-4">
          <section className="surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-[12.5px] font-semibold">
                <ScanLine size={14} className="text-teal" /> Scan a camera
              </h3>
              <span className="text-[10px] text-fg-dim">in-browser · no upload</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <QRScanner onResult={handleScan} onError={(m) => setScanError(m)} />

              <div className="space-y-3">
                <Field
                  label="Or paste a code"
                  hint="Raw payload, archlive:// deep link, or the 8-character QR ID."
                >
                  <div className="flex gap-2">
                    <input
                      className="input input-sm font-mono text-[11px]"
                      placeholder="Kxy2ge2w"
                      value={scanValue}
                      onChange={(e) => setScanValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && scanValue.trim()) handleScan(scanValue);
                      }}
                    />
                    <button
                      className="btn btn-outline btn-sm shrink-0"
                      disabled={!scanValue.trim()}
                      onClick={() => handleScan(scanValue)}
                    >
                      <KeyRound size={12} /> Read
                    </button>
                  </div>
                </Field>

                {scanError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose/25 bg-rose/[0.07] px-2.5 py-2 text-[11px] leading-relaxed text-rose">
                    <CircleX size={13} className="mt-0.5 shrink-0" />
                    {scanError}
                  </div>
                )}

                {incoming ? (
                  <div className="animate-rise space-y-2.5 rounded-xl border border-teal/25 bg-teal/[0.05] p-3">
                    <div className="flex items-center gap-2">
                      <BadgeCheck size={15} className="text-teal" />
                      <span className="text-[12px] font-medium">Code recognised</span>
                      <Pill tone={incoming.isShareCode === 1 ? "amber" : "teal"} className="ml-auto">
                        {incoming.isShareCode === 1 ? "Share code" : "Owner code"}
                      </Pill>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-line/60 bg-bg-soft/70 px-2.5 py-2">
                      <span className="font-mono text-[12.5px] text-fg">{incoming.qrid}</span>
                      <span className="font-mono text-[9.5px] text-fg-dim">fp {fingerprint(incoming.qrid)}</span>
                    </div>
                    <Field label="Camera name">
                      <input className="input input-sm" value={pairName} onChange={(e) => setPairName(e.target.value)} />
                    </Field>
                    <Field label="Location">
                      <input className="input input-sm" value={pairLocation} onChange={(e) => setPairLocation(e.target.value)} />
                    </Field>
                    <button onClick={pairIncoming} className="btn btn-primary w-full">
                      Add camera <ArrowRight size={13} />
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-line/60 bg-bg-soft/40 p-3">
                    <p className="label mb-2">Try a sample</p>
                    <button
                      onClick={() => {
                        const sample = '{"type":"code","qrid":"Rk9Tb4Nv","isShareCode":1}';
                        setScanValue(sample);
                        handleScan(sample);
                      }}
                      className="w-full rounded-lg border border-line/60 bg-panel-2/60 px-2.5 py-2 text-left font-mono text-[10px] leading-relaxed text-fg-muted transition hover:border-teal/40 hover:text-fg"
                    >
                      {`{"type":"code","qrid":"Rk9Tb4Nv","isShareCode":1}`}
                    </button>
                    <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-fg-dim">
                      <Info size={11} className="mt-0.5 shrink-0" />
                      An unpaired share code — click to watch it get recognised. Your own camera&apos;s code
                      (Kxy2ge2w) is already bound to Main Lobby in this workspace.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-2.5 text-[12.5px] font-semibold">How pairing works</h3>
            <ol className="space-y-2">
              {[
                ["Open the code", "The camera screen (or ArchLive app) shows a QR with an 8-char QR ID."],
                ["Scan or paste", "This console decodes the payload locally with jsQR — nothing is uploaded."],
                ["Claim the device", "The QR ID is bound to your workspace and the camera starts streaming."],
                ["Share safely", "Temporary share codes (isShareCode:1) expire and can be revoked any time."],
              ].map(([title, body], i) => (
                <li key={title} className="flex gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-line bg-panel-2 font-mono text-[9.5px] text-teal">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[11.5px] font-medium text-fg">{title}</p>
                    <p className="text-[10.5px] leading-relaxed text-fg-dim">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <section className="surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/60 px-4 py-2.5">
          <h3 className="text-[12.5px] font-semibold">Paired in this workspace</h3>
          <Link href="/cameras" className="text-[10.5px] text-teal hover:text-teal-bright">
            Manage all
          </Link>
        </div>
        {cameras.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={<QrCode size={18} />} title="Nothing paired yet" body="Scan a camera QR to get started." />
          </div>
        ) : (
          <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
            {cameras.map((c) => (
              <div key={c.id} className="flex items-center gap-2.5 rounded-xl border border-line/50 bg-bg-soft/40 px-2.5 py-2">
                <span className="h-9 w-14 shrink-0 overflow-hidden rounded-md border border-line/60 bg-panel-2">
                  {c.poster && <img src={c.poster} alt="" className="h-full w-full object-cover" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-[11.5px] font-medium">
                    <StatusDot status={c.status} size={5} /> {c.name}
                  </p>
                  <p className="truncate font-mono text-[10px] text-fg-dim">
                    {c.qrid} · paired {timeAgo(c.addedAt)}
                  </p>
                </div>
                <Link href={`/cameras/${c.id}`} className="btn btn-ghost btn-sm shrink-0">
                  Open
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
