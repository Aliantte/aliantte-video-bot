"use client";

import { useCallback, useMemo, useState } from "react";
import Toolbar from "@/components/Toolbar";
import ClipBin from "@/components/ClipBin";
import Trimmer from "@/components/Trimmer";
import Sequence from "@/components/Sequence";
import type { ExportSettings, SequenceClip, SourceClip, StylePreset } from "@/lib/types";
import { getVideoDuration, getThumbnail } from "@/lib/video";
import { uid } from "@/lib/format";
import { exportSequence } from "@/lib/ffmpegOps";

export default function Home() {
  const [sourceClips, setSourceClips] = useState<SourceClip[]>([]);
  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [sequence, setSequence] = useState<SequenceClip[]>([]);
  const [stylePreset, setStylePreset] = useState<StylePreset>("off");
  const [settings, setSettings] = useState<ExportSettings>({
    format: "mp4",
    resolution: "source",
    speed: 1,
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportStage, setExportStage] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);

  const sourceMap = useMemo(() => new Map(sourceClips.map((c) => [c.id, c])), [sourceClips]);
  const activeClip = activeClipId ? sourceMap.get(activeClipId) ?? null : null;

  const handleImport = useCallback(async (files: FileList) => {
    const newClips: SourceClip[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("video/")) continue;
      const url = URL.createObjectURL(file);
      const id = uid();
      newClips.push({ id, file, url, name: file.name, duration: 0 });
    }
    setSourceClips((prev) => [...prev, ...newClips]);
    if (newClips.length > 0 && !activeClipId) {
      setActiveClipId(newClips[0].id);
    }

    for (const clip of newClips) {
      try {
        const [duration, thumbnail] = await Promise.all([
          getVideoDuration(clip.url),
          getThumbnail(clip.url).catch(() => undefined),
        ]);
        setSourceClips((prev) =>
          prev.map((c) => (c.id === clip.id ? { ...c, duration, thumbnail } : c))
        );
      } catch (err) {
        console.error("Failed to read clip metadata", err);
      }
    }
  }, [activeClipId]);

  const handleAddSegment = useCallback(
    (sourceId: string, inPoint: number, outPoint: number) => {
      const source = sourceMap.get(sourceId);
      if (!source) return;
      setSequence((prev) => [
        ...prev,
        {
          id: uid(),
          sourceId,
          name: source.name,
          inPoint,
          outPoint,
          sourceDuration: source.duration,
        },
      ]);
    },
    [sourceMap]
  );

  const handleAddWholeClip = useCallback(
    (sourceId: string) => {
      const source = sourceMap.get(sourceId);
      if (!source) return;
      handleAddSegment(sourceId, 0, source.duration);
    },
    [sourceMap, handleAddSegment]
  );

  const handleExport = async () => {
    if (sequence.length === 0) return;
    setIsExporting(true);
    setExportError(null);
    try {
      const blob = await exportSequence(sequence, sourceMap, settings, (stage, ratio) => {
        setExportStage(`${stage} — ${Math.round(ratio * 100)}%`);
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sequence.${settings.format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setExportError("Export failed. Try a shorter sequence or lower resolution.");
    } finally {
      setIsExporting(false);
      setExportStage("");
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:h-screen" style={{ background: "var(--ink)" }}>
      <Toolbar
        onImport={handleImport}
        settings={settings}
        onSettingsChange={setSettings}
        stylePreset={stylePreset}
        onStylePresetChange={setStylePreset}
        onExport={handleExport}
        exportDisabled={sequence.length === 0}
        isExporting={isExporting}
      />

      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        <ClipBin
          clips={sourceClips}
          activeId={activeClipId}
          onSelect={setActiveClipId}
          onAddToSequence={handleAddWholeClip}
        />
        <Trimmer
          key={activeClip?.id ?? "none"}
          clip={activeClip}
          stylePreset={stylePreset}
          onAddSegment={handleAddSegment}
        />
      </div>

      {(isExporting || exportError) && (
        <div
          className="px-4 py-1.5 text-center font-mono text-[11px]"
          style={{
            background: exportError ? "rgba(217,97,79,0.15)" : "rgba(232,163,61,0.12)",
            color: exportError ? "var(--splice-red)" : "var(--grease)",
          }}
        >
          {exportError ?? exportStage}
        </div>
      )}

      <Sequence
        sequence={sequence}
        onReorder={setSequence}
        onRemove={(id) => setSequence((prev) => prev.filter((c) => c.id !== id))}
      />
    </div>
  );
}
