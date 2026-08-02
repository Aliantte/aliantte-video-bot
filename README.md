# Cutting Bay — video trimmer & sequencer

A browser-based video trimmer and sequencer. Import clips, trim them, arrange
them in order, and export a single stitched video — all client-side, no
upload to a server required. Built with Next.js + ffmpeg.wasm, ready to
deploy on Vercel.

## Features

- **Import** multiple video files at once (drag them from your computer)
- **Trim** each clip with a draggable in/out scrubber over the video
- **Auto-suggest trim** — detects silence/dead air in the audio track and
  suggests cut points. Style presets (Jump cut / Cinematic / Beat-synced)
  tune how aggressively it trims — this is pattern-based (silence + pacing),
  not real "trend awareness"
- **Sequence** — drag clips into any order, remove clips, see total runtime
- **Export** — trims, scales, and stitches the sequence into one file
  (MP4 or WebM), at your chosen resolution and speed, downloaded straight
  to your computer

All video processing happens in your browser via `ffmpeg.wasm` — nothing is
uploaded anywhere.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploying to Vercel

1. Push this folder to a GitHub repo.
2. Go to https://vercel.com/new and import the repo.
3. Framework preset: Next.js (auto-detected). No environment variables or
   special config needed — click Deploy.

That's it — no backend, no database, no API keys.

## Notes on limits

- Processing runs in your browser, so export time and file size are limited
  by your device (not a server). Longer/larger clips will take longer to
  export.
- The app uses the single-threaded ffmpeg.wasm core, so it doesn't need any
  special cross-origin headers to deploy — simpler, at the cost of being
  slower than a multi-threaded setup would be.

## Where to extend next

- **Real "trend" awareness**: swap the rule-based auto-trim for an LLM call
  (e.g. an API route that sends the transcript to Claude) that suggests cut
  points based on a described style/vibe.
- **Crossfades/transitions** between sequence clips (currently hard cuts).
- **Waveform display** on the scrubber for more precise manual trims.
