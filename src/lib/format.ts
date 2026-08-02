export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds - Math.floor(seconds)) * 100);
  const pad = (n: number, len = 2) => n.toString().padStart(len, "0");
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms)}`;
  return `${pad(m)}:${pad(s)}.${pad(ms)}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
