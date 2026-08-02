"use client";

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { SequenceClip } from "@/lib/types";
import { formatTime } from "@/lib/format";

interface SequenceProps {
  sequence: SequenceClip[];
  onReorder: (next: SequenceClip[]) => void;
  onRemove: (id: string) => void;
}

function SequenceChip({ clip, index, onRemove }: { clip: SequenceClip; index: number; onRemove: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: clip.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    borderColor: "var(--line)",
    background: "var(--panel-raised)",
  };

  const duration = clip.outPoint - clip.inPoint;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="shrink-0 w-36 rounded-sm border p-2 cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-center justify-between mb-1">
        <span
          className="font-mono text-[10px] px-1 rounded-sm"
          style={{ background: "var(--grease)", color: "#1a1200" }}
        >
          {index + 1}
        </span>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(clip.id);
          }}
          className="font-mono text-[11px] px-1"
          style={{ color: "var(--paper-dim)" }}
          title="Remove from sequence"
        >
          ×
        </button>
      </div>
      <p className="text-xs truncate mb-0.5" style={{ color: "var(--paper)" }}>
        {clip.name}
      </p>
      <p className="font-mono text-[10px]" style={{ color: "var(--paper-dim)" }}>
        {formatTime(duration)}
      </p>
    </div>
  );
}

export default function Sequence({ sequence, onReorder, onRemove }: SequenceProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const totalDuration = sequence.reduce((sum, c) => sum + (c.outPoint - c.inPoint), 0);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sequence.findIndex((c) => c.id === active.id);
    const newIndex = sequence.findIndex((c) => c.id === over.id);
    onReorder(arrayMove(sequence, oldIndex, newIndex));
  };

  return (
    <div
      className="border-t px-4 py-3 flex flex-col gap-2"
      style={{ borderColor: "var(--line)", background: "var(--panel)" }}
    >
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--paper-dim)" }}>
        <span>Sequence — {sequence.length} clip{sequence.length === 1 ? "" : "s"}</span>
        <span>Total {formatTime(totalDuration)}</span>
      </div>

      {sequence.length === 0 ? (
        <p className="text-xs py-4 text-center" style={{ color: "var(--paper-dim)" }}>
          Trim a clip and add it here to start building your sequence.
        </p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sequence.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {sequence.map((clip, i) => (
                <SequenceChip key={clip.id} clip={clip} index={i} onRemove={onRemove} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
