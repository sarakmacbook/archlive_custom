/**
 * ArchLive pairing helpers.
 *
 * Devices present a QR payload in this exact shape (verified against an
 * ArchLive camera pairing screen):
 *
 *   {"type":"code","qrid":"Kxy2ge2w","isShareCode":0}
 *
 * `qrid` is an 8 character code. `isShareCode` is 1 for temporary share
 * links and 0 for the device owner's permanent pairing code.
 */

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

export type PairPayload = {
  type: "code";
  qrid: string;
  isShareCode: 0 | 1;
};

export function randomQrid(length = 8) {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = "";
  for (let i = 0; i < length; i += 1) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export function encodePairPayload(qrid: string, isShareCode: 0 | 1 = 0) {
  return JSON.stringify({ type: "code", qrid, isShareCode });
}

export type ParsedScan =
  | { ok: true; qrid: string; isShareCode: 0 | 1; raw: string }
  | { ok: true; qrid: string; url: boolean; raw: string }
  | { ok: false; error: string };

/** Accepts raw JSON payloads, archlive:// deep links, or a bare 8-char code. */
export function parsePairValue(input: string): ParsedScan {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Enter or scan a pairing code first." };

  if (raw.startsWith("{")) {
    try {
      const data = JSON.parse(raw) as Partial<PairPayload> & { qrid?: string };
      if (data && typeof data.qrid === "string" && data.qrid.length >= 4) {
        return {
          ok: true,
          qrid: data.qrid,
          isShareCode: data.isShareCode === 1 ? 1 : 0,
          raw,
        };
      }
    } catch {
      return { ok: false, error: "That QR code is not an ArchLive pairing payload." };
    }
  }

  const deepLink = raw.match(/^(?:archlive:\/\/|https?:\/\/\S*?)[^\s]*?qrid=([\w-]{4,})/i);
  if (deepLink) {
    return { ok: true, qrid: deepLink[1], url: true, raw };
  }

  if (/^[\w-]{6,32}$/.test(raw)) {
    return { ok: true, qrid: raw, isShareCode: 0, raw };
  }

  return { ok: false, error: "Unrecognised code. Expected an ArchLive QR payload." };
}

export type BridgeCommand =
  | { action: "ptz"; direction: "up" | "down" | "left" | "right" | "stop"; speed?: number }
  | { action: "zoom"; direction: "in" | "out" }
  | { action: "preset"; slot: number }
  | { action: "snapshot" }
  | { action: "reboot" };

/**
 * Sends a command to a local bridge (e.g. an ONVIF/RTSP agent running on the
 * camera LAN). Vercel edge/serverless cannot reach a private LAN address, so
 * commands are POSTed directly from the browser. When no bridge is configured
 * the console falls back to demo mode and simply resolves.
 */
export async function sendBridgeCommand(
  bridgeUrl: string,
  cameraId: string,
  command: BridgeCommand,
  token?: string
): Promise<{ live: boolean; message: string }> {
  if (!bridgeUrl) {
    return { live: false, message: "Demo mode — command simulated." };
  }
  try {
    const res = await fetch(bridgeUrl.replace(/\/$/, "") + "/command", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ cameraId, ...command }),
    });
    if (!res.ok) throw new Error(`Bridge responded ${res.status}`);
    return { live: true, message: "Command acknowledged by bridge." };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bridge unreachable";
    return { live: false, message: `Bridge unreachable — ${message}` };
  }
}

/** Deterministic fingerprint used for the pairing artwork. */
export function fingerprint(qrid: string) {
  let a = 0;
  let b = 0;
  for (let i = 0; i < qrid.length; i += 1) {
    a = (a * 31 + qrid.charCodeAt(i)) % 9973;
    b = (b * 17 + qrid.charCodeAt(i) * (i + 3)) % 9973;
  }
  return `${String(a).padStart(4, "0")}-${String(b).padStart(4, "0")}`;
}
