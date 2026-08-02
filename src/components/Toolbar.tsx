"use client";

import { ChangeEvent, useRef } from "react";
import type { ExportFormat, ExportResolution, ExportSettings, StylePreset } from "@/lib/types";
import { PRESETS } from "@/lib/presets";

interface ToolbarProps {
  onImport: (files: FileList) => void;
  settings: ExportSettings;
  onSettingsChange: (s: ExportSettings) => void;
  stylePreset: StylePreset;
  onStylePresetChange: (p: StylePreset) => void;
  onExport: () => void;
  exportDisabled: boolean;
  isExporting: boolean;
}

export default function Toolbar({
  onImport,
  settings,
  onSettingsChange,
  stylePreset,
  onStylePresetChange,
  onExport,
  exportDisabled,
  isExporting,
}: ToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onImport(e.target.files);
      e.target.value = "";
    }
  };

  return (
    <header
      className="flex flex-wrap items-center gap-2.5 md:gap-3 border-b px-3 md:px-5 py-2.5 md:py-3"
      style={{ borderColor: "var(--line)", background: "var(--panel)" }}
    >
      <div className="flex items-center gap-2 mr-2">
        <div
          className="h-6 w-6 rounded-sm flex items-center justify-center font-mono text-[10px] font-bold"
          style={{ background: "var(--grease)", color: "#1a1200" }}
        >
          ✂
        </div>
        <h1 className="font-display text-sm font-bold tracking-wide uppercase" style={{ color: "var(--paper)" }}>
          Cutting Bay
        </h1>
      </div>

      <button
        onClick={() => fileInputRef.current?.click()}
        className="font-mono text-xs px-3 py-1.5 rounded-sm border transition-colors"
        style={{ borderColor: "var(--line)", color: "var(--paper)", background: "var(--panel-raised)" }}
      >
        + Import clips
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="h-6 w-px" style={{ background: "var(--line)" }} />

      <label className="flex items-center gap-1.5 font-mono text-[11px]" style={{ color: "var(--paper-dim)" }}>
        Style
        <select
          value={stylePreset}
          onChange={(e) => onStylePresetChange(e.target.value as StylePreset)}
          className="font-mono text-[11px] rounded-sm px-1.5 py-1 border"
          style={{ background: "var(--panel-raised)", borderColor: "var(--line)", color: "var(--paper)" }}
        >
          <option value="off">Manual only</option>
          {Object.entries(PRESETS).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5 font-mono text-[11px]" style={{ color: "var(--paper-dim)" }}>
        Res
        <select
          value={settings.resolution}
          onChange={(e) =>
            onSettingsChange({ ...settings, resolution: e.target.value as ExportResolution })
          }
          className="font-mono text-[11px] rounded-sm px-1.5 py-1 border"
          style={{ background: "var(--panel-raised)", borderColor: "var(--line)", color: "var(--paper)" }}
        >
          <option value="source">Source</option>
          <option value="1080">1080p</option>
          <option value="720">720p</option>
          <option value="480">480p</option>
        </select>
      </label>

      <label className="flex items-center gap-1.5 font-mono text-[11px]" style={{ color: "var(--paper-dim)" }}>
        Format
        <select
          value={settings.format}
          onChange={(e) => onSettingsChange({ ...settings, format: e.target.value as ExportFormat })}
          className="font-mono text-[11px] rounded-sm px-1.5 py-1 border"
          style={{ background: "var(--panel-raised)", borderColor: "var(--line)", color: "var(--paper)" }}
        >
          <option value="mp4">MP4</option>
          <option value="webm">WebM</option>
        </select>
      </label>

      <label className="flex items-center gap-1.5 font-mono text-[11px]" style={{ color: "var(--paper-dim)" }}>
        Speed
        <select
          value={settings.speed}
          onChange={(e) => onSettingsChange({ ...settings, speed: parseFloat(e.target.value) })}
          className="font-mono text-[11px] rounded-sm px-1.5 py-1 border"
          style={{ background: "var(--panel-raised)", borderColor: "var(--line)", color: "var(--paper)" }}
        >
          <option value="0.5">0.5x</option>
          <option value="0.75">0.75x</option>
          <option value="1">1x</option>
          <option value="1.25">1.25x</option>
          <option value="1.5">1.5x</option>
          <option value="2">2x</option>
        </select>
      </label>

      <div className="flex-1 hidden sm:block" />

      <button
        onClick={onExport}
        disabled={exportDisabled || isExporting}
        className="font-mono text-xs px-4 py-1.5 rounded-sm font-semibold transition-opacity disabled:opacity-40 w-full sm:w-auto order-last"
        style={{ background: "var(--grease)", color: "#1a1200" }}
      >
        {isExporting ? "Exporting…" : "Export sequence"}
      </button>
    </header>
  );
}
