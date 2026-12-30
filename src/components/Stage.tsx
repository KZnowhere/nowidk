"use client";

import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import dynamic from "next/dynamic";
import type { Experiment, Settings } from "@/lib/catalog";
import { neutralPointer, type Frame, type PointerState } from "@/experiments/types";
import { scenes, canvasOptions } from "@/experiments/scenes";
import type { startChrome } from "@/experiments/chrome-gpu";

const OrbitGL = dynamic(() => import("@/experiments/orbit-gl"), { ssr: false });
type Backend = "webgl" | "webgpu" | "2d";
type Drawing = { item: Experiment; settings: Settings; playing: boolean; pointer: PointerState };
export type Capture = () => HTMLCanvasElement;
type CaptureRef = RefObject<Capture | null>;

function webglAvailable() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!context;
  } catch {
    return false;
  }
}
export function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    const image = document.createElement("canvas");
    image.width = canvas.width;
    image.height = canvas.height;
    const ctx = image.getContext("2d")!;
    ctx.fillStyle = "#07080b";
    ctx.fillRect(0, 0, image.width, image.height);
    ctx.drawImage(canvas, 0, 0);
    image.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))), "image/png");
  });
}

function FlatCanvas({
  state,
  gpu,
  captureRef,
  onReady,
  onFail,
}: {
  state: Drawing;
  gpu: boolean;
  captureRef?: CaptureRef;
  onReady: () => void;
  onFail: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(state);
  const wake = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    live.current = state;
    wake.current();
  }, [state]);
  useEffect(() => {
    const canvas = ref.current!;
    let disposed = false;
    let animation = 0;
    let renderer: Awaited<ReturnType<typeof startChrome>> | undefined;
    let painter: ((frame: Frame) => void) | undefined;
    let shown = false;
    let lastFrame: Frame | undefined;
    let time = 0,
      previous = 0;
    function draw(now: number) {
      animation = 0;
      if (disposed || !painter) return;
      const { settings, playing, pointer, item } = live.current;
      const dt = previous && playing ? Math.min(0.05, (now - previous) / 1000) * settings.speed : 0;
      previous = playing ? now : 0;
      time += dt;
      lastFrame = {
        width: canvas.width,
        height: canvas.height,
        pointer,
        settings,
        time,
        dt,
        color: item.palette[settings.palette],
      };
      painter(lastFrame);
      if (!shown) {
        shown = true;
        onReady();
      }
      if (playing) schedule();
    }
    function schedule() {
      if (!animation && painter && !disposed) animation = requestAnimationFrame(draw);
    }
    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (w * h)));
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
      schedule();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    wake.current = schedule;
    async function mount() {
      if (gpu) {
        const { startChrome } = await import("@/experiments/chrome-gpu");
        if (disposed) return;
        renderer = await startChrome(canvas, () => {
          if (!disposed) onFail();
        });
        if (disposed) {
          renderer.dispose();
          return;
        }
        painter = renderer.render;
      } else {
        const ctx = canvas.getContext("2d", canvasOptions[live.current.item.slug])!;
        const scene = scenes[live.current.item.slug]();
        painter = (frame) => {
          ctx.clearRect(0, 0, frame.width, frame.height);
          ctx.save();
          scene(ctx, frame);
          ctx.restore();
        };
      }
      if (captureRef)
        captureRef.current = () => {
          // WebGPU presents and discards its swap texture at the end of a task.
          if (renderer && lastFrame) renderer.render(lastFrame);
          return canvas;
        };
      schedule();
    }
    void mount().catch(() => {
      if (!disposed && gpu) onFail();
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(animation);
      observer.disconnect();
      renderer?.dispose();
      wake.current = () => {};
      if (captureRef) captureRef.current = null;
    };
  }, [gpu, captureRef, onReady, onFail]);
  return <canvas ref={ref} />;
}

class RendererBoundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Stage({
  item,
  settings,
  paused,
  captureRef,
  gesture,
  preview = false,
  onReady,
}: {
  item: Experiment;
  settings: Settings;
  paused: boolean;
  captureRef?: CaptureRef;
  gesture: string;
  preview?: boolean;
  onReady?: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [pointer, setPointer] = useState(neutralPointer);
  const [backend, setBackend] = useState<Backend | null>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const fail = useCallback(() => {
    setReady(false);
    setBackend("2d");
  }, []);
  const show = useCallback(() => {
    setReady(true);
    onReady?.();
  }, [onReady]);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (item.slug === "orbital-flux" && webglAvailable()) setBackend("webgl");
      else if (item.slug === "liquid-chrome" && navigator.gpu) setBackend("webgpu");
      else setBackend("2d");
    });
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const ob = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    ob.observe(container.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelled = true;
      ob.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [item.slug]);
  useEffect(() => {
    if (backend !== "webgl" || !captureRef) return;
    captureRef.current = () => container.current!.querySelector("canvas")!;
    return () => {
      captureRef.current = null;
    };
  }, [captureRef, backend]);
  const playing = visible && !paused;
  const drawing = { item, settings, pointer, playing };
  function track(e: PointerEvent<HTMLDivElement>, start: boolean) {
    if (!start && e.pointerId !== drag.current?.id) return;
    if (start) {
      if (drag.current || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const { width, height, left, top } = e.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((e.clientX - left) / width) * 2 - 1));
    const y = Math.max(-1, Math.min(1, 1 - ((e.clientY - top) / height) * 2));
    const dx = start ? 0 : x - drag.current!.x,
      dy = start ? 0 : y - drag.current!.y;
    drag.current = { id: e.pointerId, x, y };
    setPointer((prev) => ({
      down: true,
      x,
      y,
      touches: prev.touches + Number(start),
      yaw: prev.yaw + dx * 2,
      pitch: prev.pitch + dy * 1.8,
    }));
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== drag.current?.id) return;
    drag.current = null;
    setPointer((prev) => ({ ...prev, down: false }));
  }
  return (
    <div
      ref={container}
      className={"stage" + (preview ? " preview" : "") + (ready ? " is-ready" : "")}
      data-renderer={backend}
      aria-label={item.title + " · " + gesture}
      role="application"
      tabIndex={0}
      onPointerDown={(e) => track(e, true)}
      onPointerMove={(e) => track(e, false)}
      onLostPointerCapture={end}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={(e) => {
        const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
        const dy = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
        if (!dx && !dy) return;
        e.preventDefault();
        setPointer((prev) => ({
          ...prev,
          x: Math.max(-1, Math.min(1, prev.x + dx * 0.08)),
          y: Math.max(-1, Math.min(1, prev.y + dy * 0.08)),
          yaw: prev.yaw + dx * 0.12,
          pitch: prev.pitch + dy * 0.12,
          down: true,
          touches: prev.touches + Number(!prev.down),
        }));
      }}
      onKeyUp={() => setPointer((prev) => ({ ...prev, down: false }))}
      onBlur={() => setPointer((prev) => ({ ...prev, down: false }))}
    >
      <div className="poster" style={{ backgroundImage: "url(/posters/" + item.slug + ".webp)" }} />
      {backend === "webgl" ? (
        <RendererBoundary fail={fail}>
          <OrbitGL {...drawing} onReady={show} onFail={fail} />
        </RendererBoundary>
      ) : (
        backend && (
          <FlatCanvas
            key={backend}
            state={drawing}
            gpu={backend === "webgpu"}
            captureRef={captureRef}
            onReady={show}
            onFail={fail}
          />
        )
      )}
    </div>
  );
}
