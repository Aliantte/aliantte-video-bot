export type StylePreset = "off" | "jumpcut" | "cinematic" | "beatsync";

export interface SourceClip {
  id: string;
  file: File;
  url: string;
  name: string;
  duration: number; // seconds, source duration
  thumbnail?: string;
}

export interface SequenceClip {
  id: string; // unique instance id (distinct from source id, since a source can be used twice)
  sourceId: string;
  name: string;
  inPoint: number; // seconds
  outPoint: number; // seconds
  sourceDuration: number;
}

export interface SilenceGap {
  start: number;
  end: number;
}

export type ExportFormat = "mp4" | "webm";
export type ExportResolution = "source" | "1080" | "720" | "480";

export interface ExportSettings {
  format: ExportFormat;
  resolution: ExportResolution;
  speed: number; // 1 = normal
}
