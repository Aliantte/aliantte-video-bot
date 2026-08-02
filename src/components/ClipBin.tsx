"use client";

import type { SourceClip } from "@/lib/types";
import { formatTime } from "@/lib/format";

interface ClipBinProps {
  clips: SourceClip[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAddToSequence: (id: string) => void;
}

export default function ClipBin({ clips, activeId, onSelect, onAddToSequence }: ClipBinProps) {
  return (
    <aside
      className="w-full md:w-64 md:shrink-0 border-b md:border-b-0 md:border-r flex flex-col"
      style={{ borderColor: "var(--line)", background: "var(--panel)" }}
    >
      <div
        className="px-4 py-2.5 border-b font-mono text-[10px] uppercase tracking-widest"
        style={{ borderColor: "var(--line)", color: "var(--paper-dim)" }}
      >
        Bin — {clips.length} clip{clips.length === 1 ? "" : "s"}
      </div>
      <div className="flex-1 md:overflow-y-auto overflow-x-auto p-2 flex flex-row md:flex-col gap-1.5 max-h-none md:max-h-none">
        {clips.length === 0 && (
          <p className="text-xs px-2 py-6 text-center w-full" style={{ color: "var(--paper-dim)" }}>
            Import clips to get started.
          </p>
        )}
        {clips.map((clip) => (
          <button
            key={clip.id}
            onClick={() => onSelect(clip.id)}
            className="text-left rounded-sm border p-2 flex gap-2 items-center transition-colors group shrink-0 w-56 md:w-auto"
            style={{
              borderColor: activeId === clip.id ? "var(--grease)" : "var(--line)",
              background: activeId === clip.id ? "var(--panel-raised)" : "transparent",
            }}
          >
            <div
              className="w-14 h-9 rounded-sm shrink-0 bg-cover bg-center flex items-center justify-center"
              style={{
                background: clip.thumbnail ? `url(${clip.thumbnail})` : "var(--panel-raised)",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              {!clip.thumbnail && <span className="text-[9px]" style={{ color: "var(--paper-dim)" }}>…</span>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs truncate" style={{ color: "var(--paper)" }}>
                {clip.name}
              </p>
              <p className="font-mono text-[10px]" style={{ color: "var(--paper-dim)" }}>
                {formatTime(clip.duration)}
              </p>
            </div>
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onAddToSequence(clip.id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.stopPropagation();
                  onAddToSequence(clip.id);
                }
              }}
              className="shrink-0 font-mono text-[13px] w-5 h-5 rounded-sm flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
              style={{ background: "var(--grease)", color: "#1a1200" }}
              title="Add whole clip to sequence"
            >
              +
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}
