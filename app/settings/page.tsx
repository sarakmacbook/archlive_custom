"use client";

import { useState } from "react";
import {
  Bell,
  Cloud,
  Database,
  Globe,
  HardDrive,
  KeyRound,
  Link2,
  Loader2,
  Plug,
  RefreshCcw,
  Save,
  ShieldCheck,
  Trash2,
  Webhook,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { Modal } from "@/components/ui/Overlay";
import { Field, Meter, Pill, Slider, Switch } from "@/components/ui/primitives";
import { sendBridgeCommand } from "@/lib/archlive";
import { gb } from "@/lib/format";

export default function SettingsPage() {
  const { settings, updateSettings, resetDemo, cameras, events, toast, unread } = useStore();
  const [workspace, setWorkspace] = useState(settings.workspace);
  const [owner, setOwner] = useState(settings.owner);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [bridgeUrl, setBridgeUrl] = useState(settings.bridgeUrl);
  const [bridgeToken, setBridgeToken] = useState(settings.bridgeToken);
  const [webhookUrl, setWebhookUrl] = useState(settings.webhookUrl);
  const [retention, setRetention] = useState(settings.retentionDays);
  const [testing, setTesting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalStorage = cameras.reduce((a, c) => a + c.storageTotalGb, 0);
  const usedStorage = cameras.reduce((a, c) => a + c.storageUsedGb, 0);
  const usagePct = totalStorage ? (usedStorage / totalStorage) * 100 : 0;

  const testBridge = async () => {
    setTesting(true);
    const result = await sendBridgeCommand(bridgeUrl || settings.bridgeUrl, "cam_lobby", { action: "snapshot" }, bridgeToken);
    setTesting(false);
    toast(result.live ? "Bridge reachable" : "Bridge not configured", {
      description: result.live
        ? "Command round-trip succeeded over HTTP."
        : "Commands are simulated until a LAN bridge URL is set. Vercel serverless cannot reach private IPs, so the browser posts directly.",
      variant: result.live ? "success" : "info",
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Workspace settings</h2>
          <p className="mt-1 text-[12px] text-fg-muted">Preferences live in this browser (localStorage) for the demo.</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Pill tone="teal">
            <ShieldCheck size={11} /> {settings.plan}
          </Pill>
          <Pill tone="slate">{cameras.length} cameras</Pill>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {/* Workspace */}
        <section className="surface space-y-3 p-4">
          <SectionTitle icon={<Globe size={14} />} title="Workspace" note="Shown across the console" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Workspace name">
              <input className="input input-sm" value={workspace} onChange={(e) => setWorkspace(e.target.value)} />
            </Field>
            <Field label="Owner">
              <input className="input input-sm" value={owner} onChange={(e) => setOwner(e.target.value)} />
            </Field>
          </div>
          <Field label="Timezone">
            <select className="input input-sm" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {["Asia/Phnom_Penh", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "America/New_York", "UTC"].map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </Field>
          <button
            onClick={() => {
              updateSettings({ workspace, owner, timezone });
              toast("Workspace saved");
            }}
            className="btn btn-outline btn-sm w-full"
          >
            <Save size={12} /> Save workspace
          </button>
        </section>

        {/* Notifications */}
        <section className="surface space-y-3 p-4">
          <SectionTitle icon={<Bell size={14} />} title="Notifications" note={`${unread} unread events`} />
          {(
            [
              ["notifyMotion", "Motion & person alerts", "Push when a detection clears the confidence threshold"],
              ["notifyOffline", "Device offline", "Alert when a camera stops heartbeating for 2 minutes"],
              ["notifyDigest", "Daily digest", "A morning summary of events across all cameras"],
              ["pushEnabled", "Browser push", "Use the Notification API for desktop alerts"],
            ] as const
          ).map(([key, label, hint]) => (
            <div key={key} className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11.5px] text-fg">{label}</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-fg-dim">{hint}</p>
              </div>
              <Switch
                checked={settings[key]}
                onChange={(v) => {
                  updateSettings({ [key]: v } as never);
                  if (key === "pushEnabled" && v) {
                    if (typeof Notification !== "undefined" && Notification.permission === "default") {
                      void Notification.requestPermission();
                    }
                  }
                }}
                label={label}
              />
            </div>
          ))}
        </section>

        {/* Storage */}
        <section className="surface space-y-3 p-4">
          <SectionTitle icon={<HardDrive size={14} />} title="Storage & retention" note={`${gb(usedStorage)} of ${gb(totalStorage)}`} />
          <Meter value={usagePct} tone={usagePct > 85 ? "rose" : "teal"} />
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Cameras", String(cameras.length)],
              ["Events", String(events.length)],
              ["Retention", `${retention}d`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line/60 bg-bg-soft/50 px-2.5 py-2">
                <p className="text-[9px] uppercase tracking-[0.12em] text-fg-dim">{k}</p>
                <p className="mt-0.5 text-[13px] font-medium">{v}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="label mb-1.5">Footage retention</p>
            <Slider value={retention} min={1} max={90} onChange={setRetention} suffix="d" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] text-fg-muted">Cloud backup copy</span>
            <Switch
              checked={settings.cloudBackup}
              onChange={(v) => {
                updateSettings({ cloudBackup: v });
                toast(`Cloud backup ${v ? "enabled" : "disabled"}`, { variant: "info" });
              }}
              label="Cloud backup"
            />
          </div>
          <button
            onClick={() => {
              updateSettings({ retentionDays: retention });
              toast("Retention applied", { description: `Clips older than ${retention} days rotate out automatically.` });
            }}
            className="btn btn-outline btn-sm w-full"
          >
            <Save size={12} /> Apply retention
          </button>
        </section>

        {/* Integrations */}
        <section className="surface space-y-3 p-4">
          <SectionTitle icon={<Plug size={14} />} title="Camera bridge & webhooks" note="Unlock real PTZ + media" />
          <Field
            label="Bridge URL"
            hint="A small service on your LAN that translates commands into ONVIF/RTSP. The browser calls it directly."
          >
            <input
              className="input input-sm font-mono text-[11px]"
              placeholder="http://192.168.1.10:8088"
              value={bridgeUrl}
              onChange={(e) => setBridgeUrl(e.target.value)}
            />
          </Field>
          <Field label="Bridge token" hint="Sent as a bearer token on every command.">
            <div className="relative">
              <KeyRound size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-dim" />
              <input
                className="input input-sm pl-7 font-mono text-[11px]"
                type="password"
                placeholder="optional"
                value={bridgeToken}
                onChange={(e) => setBridgeToken(e.target.value)}
              />
            </div>
          </Field>
          <Field label="Alert webhook" hint="POSTs each new detection as JSON. Works from the browser — never from the Vercel function.">
            <div className="relative">
              <Webhook size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-dim" />
              <input
                className="input input-sm pl-7 font-mono text-[11px]"
                placeholder="https://hooks.example.com/archlive"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
              />
            </div>
          </Field>
          <div className="flex gap-2">
            <button
              onClick={() => {
                updateSettings({ bridgeUrl, bridgeToken, webhookUrl });
                toast("Integrations saved");
              }}
              className="btn btn-outline btn-sm flex-1"
            >
              <Save size={12} /> Save
            </button>
            <button onClick={testBridge} className="btn btn-outline btn-sm" disabled={testing}>
              {testing ? <Loader2 size={12} className="animate-spin" /> : <RefreshCcw size={12} />}
              Test bridge
            </button>
          </div>
        </section>

        {/* How it runs */}
        <section className="surface space-y-3 p-4">
          <SectionTitle icon={<Cloud size={14} />} title="Deployment notes" note="Vercel-ready" />
          <ul className="space-y-2 text-[11px] leading-relaxed text-fg-muted">
            <li className="flex gap-2">
              <Database size={12} className="mt-0.5 shrink-0 text-teal" />
              State is stored in <code className="text-fg">localStorage</code> so the console works with zero
              infrastructure. Swap <code className="text-fg">lib/store.tsx</code> for your API to go multi-user.
            </li>
            <li className="flex gap-2">
              <Link2 size={12} className="mt-0.5 shrink-0 text-teal" />
              Browser → camera traffic (HLS, MJPEG, bridge commands) runs client-side because serverless functions
              cannot reach your private LAN.
            </li>
            <li className="flex gap-2">
              <Bell size={12} className="mt-0.5 shrink-0 text-teal" />
              Webhook deliveries and push notifications are wired to the client; add a queue for reliability at scale.
            </li>
          </ul>
          <div className="rounded-lg border border-line/60 bg-bg-soft/50 px-3 py-2 font-mono text-[10px] leading-relaxed text-fg-dim">
            npm run build → deploy to Vercel
            <br />
            no environment variables required
          </div>
        </section>

        {/* Danger zone */}
        <section className="surface space-y-3 border-rose/20 p-4 lg:col-span-2">
          <SectionTitle icon={<Trash2 size={14} className="text-rose" />} title="Danger zone" note="Irreversible locally" />
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose/20 bg-rose/[0.05] px-3.5 py-3">
            <div>
              <p className="text-[12px] font-medium text-fg">Reset demo workspace</p>
              <p className="mt-0.5 max-w-lg text-[10.5px] leading-relaxed text-fg-muted">
                Restores the five seeded cameras, events and settings. Any cameras you paired and clips you reviewed
                in this browser are discarded.
              </p>
            </div>
            <button onClick={() => setConfirmReset(true)} className="btn btn-danger btn-sm shrink-0">
              <RefreshCcw size={12} /> Reset data
            </button>
          </div>
        </section>
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset the workspace?"
        description="Seeded cameras return, and everything you paired in this browser is removed."
        width="max-w-md"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                resetDemo();
                setConfirmReset(false);
                toast("Workspace reset", { description: "Demo data restored.", variant: "info" });
              }}
            >
              <Trash2 size={13} /> Reset everything
            </button>
          </>
        }
      >
        <p className="text-[12px] leading-relaxed text-fg-muted">
          This only affects the data saved in your browser. No camera hardware is unpaired and no cloud footage is
          deleted.
        </p>
      </Modal>
    </div>
  );
}

function SectionTitle({ icon, title, note }: { icon: React.ReactNode; title: string; note?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 text-[12.5px] font-semibold">
        <span className="text-teal">{icon}</span>
        {title}
      </h3>
      {note && <span className="text-[10px] text-fg-dim">{note}</span>}
    </div>
  );
}
