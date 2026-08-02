// Browser-native helpers: reading duration and grabbing a thumbnail frame,
// done via the HTML5 video element + canvas so we don't need ffmpeg for these.

export function getVideoDuration(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    v.onloadedmetadata = () => {
      resolve(v.duration);
      v.remove();
    };
    v.onerror = () => reject(new Error("Could not read video metadata"));
  });
}

export function getThumbnail(url: string, atSeconds = 0.5): Promise<string> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.src = url;
    v.crossOrigin = "anonymous";

    const capture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = Math.round((160 * v.videoHeight) / v.videoWidth) || 90;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas not supported"));
        return;
      }
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.7));
      v.remove();
    };

    v.onloadedmetadata = () => {
      const seekTo = Math.min(atSeconds, Math.max(v.duration - 0.1, 0));
      v.currentTime = seekTo;
    };
    v.onseeked = capture;
    v.onerror = () => reject(new Error("Could not load video for thumbnail"));
  });
}
