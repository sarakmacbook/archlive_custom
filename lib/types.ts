export type CameraStatus = "online" | "offline" | "warning";

export type StreamKind = "demo" | "webcam" | "hls" | "mjpeg";

export type Camera = {
  id: string;
  name: string;
  location: string;
  qrid: string;
  status: CameraStatus;
  source: StreamKind;
  streamUrl?: string;
  poster: string;
  model: string;
  firmware: string;
  ip: string;
  resolution: string;
  fps: number;
  bitrateKbps: number;
  latencyMs: number;
  hasPtz: boolean;
  recording: boolean;
  motionDetection: boolean;
  nightVision: boolean;
  audio: boolean;
  sensitivity: number;
  retentionDays: number;
  storageUsedGb: number;
  storageTotalGb: number;
  uptimePct: number;
  signal: number;
  zones: boolean[];
  addedAt: string;
  lastEventAt?: string;
  notes?: string;
};

export type EventType = "person" | "vehicle" | "motion" | "audio" | "pet" | "system";
export type Severity = "low" | "medium" | "high";

export type CameraEvent = {
  id: string;
  cameraId: string;
  type: EventType;
  severity: Severity;
  at: string;
  thumb: string;
  clipSeconds?: number;
  confidence?: number;
  note?: string;
  viewed: boolean;
};

export type ActivityKind = "pair" | "settings" | "alert" | "stream" | "zone";

export type Activity = {
  id: string;
  kind: ActivityKind;
  text: string;
  at: string;
  cameraId?: string;
};

export type Settings = {
  workspace: string;
  owner: string;
  plan: string;
  timezone: string;
  notifyMotion: boolean;
  notifyOffline: boolean;
  notifyDigest: boolean;
  pushEnabled: boolean;
  retentionDays: number;
  cloudBackup: boolean;
  bridgeUrl: string;
  bridgeToken: string;
  webhookUrl: string;
};

export type CameraDraft = {
  name: string;
  location: string;
  source: StreamKind;
  streamUrl?: string;
  qrid?: string;
  model?: string;
  poster?: string;
  hasPtz?: boolean;
};

export type ToastVariant = "success" | "info" | "error";

export type Toast = {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
};
