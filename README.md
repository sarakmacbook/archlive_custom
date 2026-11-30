# ArchLive Console

A web UI for managing cameras that pair with **ArchLive** over QR codes.

Built with Next.js 15 (App Router), React 19, Tailwind CSS v4 and TypeScript. No backend required — it deploys to Vercel as-is and keeps workspace state in the browser.

---

## What's inside

| Page | What it does |
| --- | --- |
| `/` **Overview** | Fleet health, today's events, live wall previews, storage ring, activity feed |
| `/live` **Live wall** | 1 / 4 / 9-up grids, auto-cycle mode, focused player with snapshot + fullscreen |
| `/cameras` **Cameras** | Grid + table views, filters, search, per-device storage and signal |
| `/cameras/[id]` **Camera detail** | Live player, recordings timeline, motion-zone editor, PTZ pad, device settings |
| `/events` **Events** | Filterable detection log, day grouping, detail drawer, CSV export |
| `/pair` **Pairing studio** | Generates the exact QR the ArchLive app scans, plus an in-browser scanner |
| `/settings` **Settings** | Workspace, notifications, retention, bridge/webhook config, demo reset |

### Pairing is the real thing

The QR payload schema was taken from an actual ArchLive camera pairing screen:

```json
{"type":"code","qrid":"Kxy2ge2w","isShareCode":0}
```

- `qrid` — 8-character pairing code
- `isShareCode` — `0` owner / permanent code, `1` temporary share code

The pairing studio encodes your code with that schema, renders it with a center logo and `H`-level error correction, and can scan a camera's own QR with `getUserMedia` + **jsQR** entirely in the browser. Scanning works on macOS/Windows/Android/iOS browsers that expose `mediaDevices`; pasting the payload (or just the 8-character code) always works as a fallback.

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run typecheck
```

## Deploy to Vercel

**Option A — CLI**

```bash
npm i -g vercel
vercel           # preview deployment
vercel --prod    # production
```

**Option B — Git**

Push this repository to GitHub, then **Vercel → Add New → Project → Import**. Vercel detects Next.js automatically; there are no environment variables to set.

> Camera hardware is usually on a private LAN. Anything that talks to a camera (HLS/MJPEG playback, PTZ bridge calls, snapshot capture) runs in the **browser**, not in a Vercel function, so deployment location does not matter.

## Demo data vs. real hardware

The console ships with five seeded cameras and a history of events so the UI is explorable immediately. It is explicit about what is live:

**Really working in the browser**

- QR generation (qrcode.react) and QR scanning (jsQR + getUserMedia)
- Adding a camera from a 2K/4K HLS (`.m3u8`) or MJPEG stream URL — played with `hls.js` / `<img>`
- "This device" mode: your webcam becomes a camera tile with a genuine live feed
- Snapshot capture (canvas → PNG download), fullscreen, mute, quality labels
- Event filtering, CSV export, motion-zone editing, retention/sensitivity settings
- Everything persists in `localStorage` across reloads

**Simulated until you connect a bridge**

- The five seeded feeds are looping stills (there is no hardware behind them)
- PTZ / preset / reboot commands resolve locally when no bridge URL is configured
- Clip export and webhook delivery need a real storage/queue backend
- Storage figures are per-camera demo values

### Connecting a camera

1. Open the camera → **Settings → Stream source**.
2. Paste an HLS or MJPEG URL, e.g. `https://gateway.local/cam-lobby/index.m3u8`.
3. Save — the player switches from the demo still to the real stream.

RTSP cannot be played by browsers directly. Run a gateway on the LAN (Frigate, go2rtc, MediaMTX, an NVR's HLS endpoint) and point the console at its HLS output.

### Connecting a PTZ bridge

Set **Settings → Bridge URL** (and token). The console POSTs to `{bridgeUrl}/command`:

```http
POST /command
Authorization: Bearer <token>
Content-Type: application/json

{ "cameraId": "cam_lobby", "action": "ptz", "direction": "left" }
```

Supported actions: `ptz` (`up|down|left|right|stop`), `zoom` (`in|out`), `preset` (`slot`), `snapshot`, `reboot`. Any 2xx is treated as success; failures surface as a toast and never break the UI.

## Architecture

```
app/
  layout.tsx            root shell, fonts, metadata
  page.tsx              overview dashboard
  live/                 live wall
  cameras/              list + [id] detail (live, recordings, motion, settings)
  events/               event log + CSV export
  pair/                 pairing studio (QR generate + scan)
  settings/             workspace configuration
  globals.css           design tokens, base styles, component classes
components/
  AppShell.tsx          sidebar, topbar, notifications, mobile nav
  CameraPlayer.tsx      demo / webcam / HLS / MJPEG player with HUD + controls
  CameraTile.tsx        feed tile with live overlays
  QRScanner.tsx         getUserMedia + jsQR decoder loop
  AddCameraModal.tsx    pair / stream URL / local webcam flows
  CommandPalette.tsx    ⌘K navigation
  PTZPad.tsx, EventItem.tsx, LiveStamp.tsx, Logo.tsx, ui/*
lib/
  types.ts              Camera, CameraEvent, Settings models
  store.tsx             persisted store (localStorage) + toasts + commands
  archlive.ts           pairing payload encode/parse, bridge client, fingerprints
  seed.ts               demo fleet and event history
  format.ts             time, bytes, CSV helpers
public/cams/*.jpg       demo camera stills
```

### Going multi-user

`lib/store.tsx` is the only place that touches persistence. Replace the `localStorage` reads/writes with calls to your API (or a database via route handlers) and the entire UI keeps working — the `Store` interface already models cameras, events, activity, settings and commands.

Two things to move server-side when you do:

- Store bridge tokens server-side; the demo keeps them in `localStorage`.
- Add auth (Vercel supports any Next.js middleware/session approach) before exposing devices.

## Design notes

- Dark "control room" palette: near-black navy surfaces, teal accent (`#2dd4bf`), amber/rose for warnings.
- Geist Sans/Mono self-hosted through the `geist` package — no runtime font fetches, so builds work offline.
- CCTV realism comes from generated stills plus CSS: vignette + film grain (`.feed-grain`), slow drift, scanline, blinking REC, tabular mono timestamps.
- Fully responsive: sidebar collapses to a drawer, camera grids reflow, tables scroll horizontally.

## Keyboard shortcuts

- `⌘K` / `Ctrl K` — command palette (cameras, pages, actions)
- `Esc` — close dialogs, drawers and the palette
