// The record surface never resizes, even if the device rotates mid-clip.
export const clipLimit = 30;
export function clipSize(width: number, height: number) {
  // Keep the encode close to 720p even for square or portrait stages.
  const scale = Math.min(1, 1280 / Math.max(width, height), Math.sqrt((1280 * 720) / (width * height)));
  const even = (v: number) => Math.max(2, 2 * Math.floor((v * scale) / 2));
  return { width: even(width), height: even(height) };
}
export function clipFormat() {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function" ||
    !HTMLCanvasElement.prototype.captureStream
  )
    return;
  return ["video/mp4;codecs=avc1.42001f", "video/mp4;codecs=avc1", "video/mp4"].find((type) =>
    MediaRecorder.isTypeSupported(type),
  );
}
export type Clip = { stop: () => void; cancel: () => void };
export function recordClip(
  format: string,
  source: () => HTMLCanvasElement | undefined,
  finish: (blob: Blob | null) => void,
): Clip {
  const first = source();
  if (!first) throw new Error("Stage unavailable");
  const canvas = document.createElement("canvas");
  const { width, height } = clipSize(first.width, first.height);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  function paint(frame: HTMLCanvasElement) {
    const ratio = Math.min(width / frame.width, height / frame.height);
    const w = frame.width * ratio,
      h = frame.height * ratio;
    ctx.fillStyle = "#07080b";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(frame, (width - w) / 2, (height - h) / 2, w, h);
  }
  paint(first);
  const fps = 24;
  const stream = canvas.captureStream(fps);
  let recorder: MediaRecorder;
  const chunks: Blob[] = [];
  let cancelled = false,
    failed = false,
    stopping = false;
  let raf = 0,
    timeout = 0,
    nextFrame = 0;
  function release() {
    cancelAnimationFrame(raf);
    clearTimeout(timeout);
    document.removeEventListener("visibilitychange", visibility);
    stream.getTracks().forEach((track) => track.stop());
  }
  function stop() {
    if (stopping) return;
    stopping = true;
    cancelAnimationFrame(raf);
    if (recorder.state !== "inactive") recorder.stop();
  }
  function visibility() {
    if (document.hidden) stop();
  }
  function tick(now: number) {
    if (stopping) return;
    if (now >= nextFrame) {
      try {
        // A restart may briefly unmount the scene. Hold the previous frame.
        const frame = source();
        if (frame) paint(frame);
        nextFrame = Math.max(now + 500 / fps, nextFrame + 1000 / fps);
      } catch {
        failed = true;
        stop();
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  }
  try {
    recorder = new MediaRecorder(stream, { mimeType: format, videoBitsPerSecond: 5_000_000 });
    recorder.ondataavailable = ({ data }) => {
      if (!cancelled && data.size) chunks.push(data);
    };
    recorder.onerror = () => {
      failed = true;
      stop();
    };
    recorder.onstop = async () => {
      release();
      if (cancelled) return;
      let clip: Blob | null = null;
      if (!failed && chunks.length) {
        const data = new Blob(chunks, { type: "video/mp4" });
        try {
          // Some browsers silently substitute a different container.
          if ((await data.slice(4, 8).text()) === "ftyp") clip = data;
        } catch {
          clip = null;
        }
      }
      if (!cancelled) finish(clip);
    };
    recorder.start();
    raf = requestAnimationFrame(tick);
    timeout = window.setTimeout(stop, clipLimit * 1000);
    document.addEventListener("visibilitychange", visibility);
  } catch (error) {
    release();
    throw error;
  }
  return {
    stop,
    cancel() {
      cancelled = true;
      stop();
      release();
    },
  };
}
