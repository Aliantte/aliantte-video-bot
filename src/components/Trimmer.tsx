"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SilenceGap, SourceClip, StylePreset } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { detectSilence, silenceToKeepSegments } from "@/lib/ffmpegOps";
import { PRESETS } from "@/lib/presets";

interface TrimmerProps {
  clip: SourceClip | null;
  stylePreset: StylePreset;
  onAddSegment: (sourceId: string, inPoint: number, outPoint: number) => void;
}

export default function Trimmer({ clip, stylePreset, onAddSegment }: TrimmerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const [inPoint, setInPoint] = useState(0);
  // null = "not yet touched by the user", so it tracks duration as metadata loads
  const [manualOut, setManualOut] = useState<number | null>(null);
  const outPoint = manualOut ?? clip?.duration ?? 0;
  const setOutPoint = setManualOut;
  const [dragging, setDragging] = useState<"in" | "out" | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [suggestions, setSuggestions] = useState<{ start: number; end: number }[]>([]);
  const [gaps, setGaps] = useState<SilenceGap[]>([]);
  const [error, setError] = useState<string | null>(null);

  const pctToTime = useCallback(
    (clientX: number) => {
      if (!trackRef.current || !clip) return 0;
      const rect = trackRef.current.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return ratio * clip.duration;
    },
    [clip]
  );

  useEffect(() => {
    if (!dragging) return;
    const handleMove = (e: PointerEvent) => {
      const t = pctToTime(e.clientX);
      if (dragging === "in") {
        setInPoint(Math.min(t, outPoint - 0.05));
      } else {
        setOutPoint(Math.max(t, inPoint + 0.05));
      }
    };
    const handleUp = () => setDragging(null);
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [dragging, inPoint, outPoint, pctToTime]);

  const runAutoTrim = async () => {
    if (!clip) return;
    setAnalyzing(true);
    setError(null);
    try {
      const cfg = stylePreset !== "off" ? PRESETS[stylePreset] : PRESETS.jumpcut;
      const detected = await detectSilence(clip, {
        noiseDb: cfg.noiseDb,
        minDuration: cfg.minSilence,
      });
      setGaps(detected);
      const keep = silenceToKeepSegments(detected, clip.duration, cfg.padding);
      setSuggestions(keep);
      if (keep.length > 0) {
        setInPoint(keep[0].start);
        setOutPoint(keep[0].end);
      }
    } catch (err) {
      console.error(err);
      setError("Couldn't analyze audio for this clip — try trimming manually.");
    } finally {
      setAnalyzing(false);
    }
  };

  if (!clip) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ color: "var(--paper-dim)" }}>
        <p className="text-sm">Select a clip from the bin to preview and trim it.</p>
      </div>
    );
  }

  const inPct = (inPoint / clip.duration) * 100;
  const outPct = (outPoint / clip.duration) * 100;

  return (
    <div className="flex-1 flex flex-col min-h-0 p-4 md:p-5 gap-4">
      <div
        className="flex-1 min-h-[220px] md:min-h-0 rounded-md overflow-hidden flex items-center justify-center"
        style={{ background: "#000" }}
      >
        <video
          ref={videoRef}
          src={clip.url}
          controls
          className="max-h-full max-w-full"
          onLoadedMetadata={() => {
            if (videoRef.current) videoRef.current.currentTime = inPoint;
          }}
        />
      </div>

      <div className="flex items-center justify-between font-mono text-[11px]" style={{ color: "var(--paper-dim)" }}>
        <span>
          IN <span style={{ color: "var(--grease)" }}>{formatTime(inPoint)}</span>
        </span>
        <span>
          Selection {formatTime(outPoint - inPoint)}
        </span>
        <span>
          OUT <span style={{ color: "var(--grease)" }}>{formatTime(outPoint)}</span>
        </span>
      </div>

      {/* Scrubber / trim track */}
      <div
        ref={trackRef}
        className="relative h-12 rounded-sm select-none"
        style={{ background: "var(--panel-raised)", border: "1px solid var(--line)", touchAction: "none" }}
      >
        {/* silence gap ticks */}
        {gaps.map((g, i) => (
          <div
            key={i}
            className="absolute top-0 bottom-0"
            style={{
              left: `${(g.start / clip.duration) * 100}%`,
              width: `${((g.end - g.start) / clip.duration) * 100}%`,
              background: "rgba(217, 97, 79, 0.25)",
            }}
            title="Detected silence"
          />
        ))}

        {/* dimmed outside selection */}
        <div
          className="absolute top-0 bottom-0 left-0"
          style={{ width: `${inPct}%`, background: "rgba(0,0,0,0.55)" }}
        />
        <div
          className="absolute top-0 bottom-0 right-0"
          style={{ width: `${100 - outPct}%`, background: "rgba(0,0,0,0.55)" }}
        />

        {/* selected range border */}
        <div
          className="absolute top-0 bottom-0 pointer-events-none"
          style={{
            left: `${inPct}%`,
            width: `${outPct - inPct}%`,
            borderTop: "2px solid var(--grease)",
            borderBottom: "2px solid var(--grease)",
          }}
        />

        {/* in handle — styled like a splice mark */}
        <div
          onPointerDown={() => setDragging("in")}
          className="absolute top-0 bottom-0 w-6 -ml-3 cursor-ew-resize flex items-center justify-center"
          style={{ left: `${inPct}%`, touchAction: "none" }}
        >
          <div className="w-1 h-full" style={{ background: "var(--grease)" }} />
        </div>

        {/* out handle */}
        <div
          onPointerDown={() => setDragging("out")}
          className="absolute top-0 bottom-0 w-6 -ml-3 cursor-ew-resize flex items-center justify-center"
          style={{ left: `${outPct}%`, touchAction: "none" }}
        >
          <div className="w-1 h-full" style={{ background: "var(--grease)" }} />
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={runAutoTrim}
          disabled={analyzing}
          className="font-mono text-xs px-3 py-1.5 rounded-sm border disabled:opacity-50 w-full sm:w-auto"
          style={{ borderColor: "var(--line)", background: "var(--panel-raised)", color: "var(--paper)" }}
        >
          {analyzing ? "Analyzing audio…" : "Auto-suggest trim"}
        </button>

        {suggestions.length > 1 && (
          <div className="flex items-center gap-1.5 font-mono text-[11px]" style={{ color: "var(--paper-dim)" }}>
            {suggestions.length} segments found:
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => {
                  setInPoint(s.start);
                  setOutPoint(s.end);
                }}
                className="px-1.5 py-0.5 rounded-sm border"
                style={{ borderColor: "var(--line)" }}
              >
                #{i + 1}
              </button>
            ))}
          </div>
        )}

        {error && (
          <span className="text-[11px]" style={{ color: "var(--splice-red)" }}>
            {error}
          </span>
        )}

        <div className="flex-1 hidden sm:block" />

        <button
          onClick={() => onAddSegment(clip.id, inPoint, outPoint)}
          className="font-mono text-xs px-4 py-1.5 rounded-sm font-semibold w-full sm:w-auto"
          style={{ background: "var(--splice-green)", color: "#0a1a10" }}
        >
          Add trim to sequence →
        </button>
      </div>
    </div>
  );
}
