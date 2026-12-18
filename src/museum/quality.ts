export type QualityName = "high" | "medium" | "low";
export type QualitySetting = "auto" | QualityName;

const QUALITY_KEY = "museum-quality";
const MODE_KEY = "museum-nav-mode";

export interface QualitySignals {
  mobile: boolean;
  cores: number;
  memory: number;
  dpr: number;
}

export function detectQuality(signals: QualitySignals): QualityName {
  if (signals.mobile && (signals.memory <= 3 || (signals.cores <= 4 && signals.memory <= 4))) return "low";
  if (signals.mobile || (signals.cores <= 4 && signals.memory <= 4)) return "medium";
  return "high";
}

export function scalingFor(quality: QualityName, dpr: number): number {
  const ratio = Math.max(1, dpr);
  const factor = quality === "high" ? (ratio > 1.75 ? 1.35 : 1) : quality === "medium" ? 1.5 : 2;
  return factor / ratio;
}

export function readQualitySetting(): QualitySetting {
  const stored = sessionStorage.getItem(QUALITY_KEY);
  if (stored === "high" || stored === "medium" || stored === "low" || stored === "auto") return stored;
  return "auto";
}

export function writeQualitySetting(setting: QualitySetting): void {
  sessionStorage.setItem(QUALITY_KEY, setting);
}

export type NavMode = "walk" | "explore";

export function readNavMode(): NavMode {
  return sessionStorage.getItem(MODE_KEY) === "explore" ? "explore" : "walk";
}

export function writeNavMode(mode: NavMode): void {
  sessionStorage.setItem(MODE_KEY, mode);
}

export function currentSignals(): QualitySignals {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = window.matchMedia("(pointer: coarse)").matches;
  return {
    mobile,
    cores: navigator.hardwareConcurrency || 4,
    memory: nav.deviceMemory || (mobile ? 4 : 8),
    dpr: window.devicePixelRatio || 1,
  };
}

export function resolveQuality(setting: QualitySetting, signals: QualitySignals = currentSignals()): QualityName {
  return setting === "auto" ? detectQuality(signals) : setting;
}
