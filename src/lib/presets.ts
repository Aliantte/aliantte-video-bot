import type { StylePreset } from "./types";

export interface PresetConfig {
  label: string;
  description: string;
  noiseDb: number;
  minSilence: number; // seconds — shorter = more aggressive cutting
  padding: number;
}

export const PRESETS: Record<Exclude<StylePreset, "off">, PresetConfig> = {
  jumpcut: {
    label: "Jump cut",
    description: "Aggressively trims pauses for a fast, punchy pace.",
    noiseDb: -28,
    minSilence: 0.3,
    padding: 0.06,
  },
  cinematic: {
    label: "Cinematic",
    description: "Leaves breathing room around cuts for a slower feel.",
    noiseDb: -35,
    minSilence: 0.9,
    padding: 0.35,
  },
  beatsync: {
    label: "Beat-synced",
    description: "Uses the same silence detection, tuned for music-driven edits.",
    noiseDb: -32,
    minSilence: 0.5,
    padding: 0.15,
  },
};
