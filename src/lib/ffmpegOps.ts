import { fetchFile } from "@ffmpeg/util";
import { getFFmpeg } from "./ffmpeg";
import type { ExportSettings, SequenceClip, SilenceGap, SourceClip } from "./types";

// --- Silence detection, used to power "auto trim" ---
// Runs ffmpeg's silencedetect filter and parses the start/end markers it
// prints to the log. This is what stands in for "smart" auto-trim: it finds
// dead air (the most common thing people actually cut), rather than any
// real awareness of editing trends.
export async function detectSilence(
  clip: SourceClip,
  opts: { noiseDb?: number; minDuration?: number } = {}
): Promise<SilenceGap[]> {
  const { noiseDb = -30, minDuration = 0.5 } = opts;
  const ffmpeg = await getFFmpeg();
  const inputName = `in-${clip.id}.tmp`;

  const gaps: SilenceGap[] = [];
  let pendingStart: number | null = null;

  const logHandler = ({ message }: { message: string }) => {
    const startMatch = message.match(/silence_start:\s*([\d.]+)/);
    const endMatch = message.match(/silence_end:\s*([\d.]+)/);
    if (startMatch) {
      pendingStart = parseFloat(startMatch[1]);
    } else if (endMatch && pendingStart !== null) {
      gaps.push({ start: pendingStart, end: parseFloat(endMatch[1]) });
      pendingStart = null;
    }
  };

  ffmpeg.on("log", logHandler);
  try {
    await ffmpeg.writeFile(inputName, await fetchFile(clip.file));
    await ffmpeg.exec([
      "-i",
      inputName,
      "-af",
      `silencedetect=noise=${noiseDb}dB:d=${minDuration}`,
      "-f",
      "null",
      "-",
    ]);
  } finally {
    ffmpeg.off("log", logHandler);
    try {
      await ffmpeg.deleteFile(inputName);
    } catch {
      // ignore cleanup errors
    }
  }

  return gaps;
}

// Turn detected silence gaps into suggested "keep" segments (the inverse).
export function silenceToKeepSegments(
  gaps: SilenceGap[],
  totalDuration: number,
  padding = 0.15
): { start: number; end: number }[] {
  const segments: { start: number; end: number }[] = [];
  let cursor = 0;
  for (const gap of gaps) {
    const segStart = cursor;
    const segEnd = Math.max(gap.start + padding, segStart);
    if (segEnd - segStart > 0.2) {
      segments.push({ start: segStart, end: segEnd });
    }
    cursor = Math.max(gap.end - padding, cursor);
  }
  if (totalDuration - cursor > 0.2) {
    segments.push({ start: cursor, end: totalDuration });
  }
  return segments;
}

const RES_MAP: Record<string, string> = {
  "1080": "1920:1080",
  "720": "1280:720",
  "480": "854:480",
};

export async function exportSequence(
  sequence: SequenceClip[],
  sources: Map<string, SourceClip>,
  settings: ExportSettings,
  onProgress?: (stage: string, ratio: number) => void
): Promise<Blob> {
  const ffmpeg = await getFFmpeg(undefined, (ratio) => {
    onProgress?.("encoding", ratio);
  });

  const scaleFilter =
    settings.resolution === "source"
      ? null
      : `scale=${RES_MAP[settings.resolution]}:force_original_aspect_ratio=decrease,pad=${RES_MAP[
          settings.resolution
        ]}:(ow-iw)/2:(oh-ih)/2`;

  const segmentFiles: string[] = [];

  for (let i = 0; i < sequence.length; i++) {
    const clip = sequence[i];
    const source = sources.get(clip.sourceId);
    if (!source) continue;

    onProgress?.(`trimming clip ${i + 1} of ${sequence.length}`, i / sequence.length);

    const inputName = `src-${clip.id}.tmp`;
    const outputName = `seg-${i}.mp4`;

    await ffmpeg.writeFile(inputName, await fetchFile(source.file));

    const duration = clip.outPoint - clip.inPoint;
    const args = [
      "-ss",
      clip.inPoint.toString(),
      "-i",
      inputName,
      "-t",
      duration.toString(),
    ];

    const filters: string[] = [];
    if (scaleFilter) filters.push(scaleFilter);
    if (settings.speed !== 1) {
      filters.push(`setpts=${(1 / settings.speed).toFixed(4)}*PTS`);
    }
    if (filters.length) {
      args.push("-vf", filters.join(","));
    }
    if (settings.speed !== 1) {
      args.push("-af", `atempo=${Math.min(2, Math.max(0.5, settings.speed)).toFixed(3)}`);
    }

    args.push(
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "-r",
      "30",
      outputName
    );

    await ffmpeg.exec(args);
    await ffmpeg.deleteFile(inputName);
    segmentFiles.push(outputName);
  }

  onProgress?.("stitching sequence", 0.9);

  const concatList = segmentFiles.map((f) => `file '${f}'`).join("\n");
  await ffmpeg.writeFile("concat.txt", concatList);

  const finalName = `output.${settings.format === "webm" ? "webm" : "mp4"}`;
  const concatArgs = ["-f", "concat", "-safe", "0", "-i", "concat.txt"];

  if (settings.format === "webm") {
    concatArgs.push("-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "30", "-c:a", "libopus", finalName);
  } else {
    concatArgs.push("-c", "copy", finalName);
  }

  await ffmpeg.exec(concatArgs);

  const data = await ffmpeg.readFile(finalName);
  const bytes = data as Uint8Array;

  // cleanup
  for (const f of segmentFiles) {
    try {
      await ffmpeg.deleteFile(f);
    } catch {}
  }
  try {
    await ffmpeg.deleteFile("concat.txt");
    await ffmpeg.deleteFile(finalName);
  } catch {}

  onProgress?.("done", 1);

  return new Blob([bytes.buffer as ArrayBuffer], {
    type: settings.format === "webm" ? "video/webm" : "video/mp4",
  });
}
