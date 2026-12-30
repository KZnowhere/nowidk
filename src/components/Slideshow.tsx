"use client";

import { Suspense, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GalleryHorizontalEnd,
  Pause,
  Play,
  Timer,
  X,
} from "lucide-react";
import { settingsQuery, sanitize } from "@/lib/catalog";
import { slides, slideDuration, durations } from "@/lib/slides";
import {
  readSettings,
  useLanguage,
  useMounted,
  useMotionPreference,
  useSaved,
  usePresets,
  useValue,
  write,
} from "@/lib/preferences";
import { Logo, LanguageMenu } from "./Common";
import Stage from "./Stage";

export default function Slideshow() {
  const mounted = useMounted();
  const loading = (
    <main className="loading">
      <h1>NowIDK</h1>
    </main>
  );
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={loading}>{mounted ? <Player /> : loading}</Suspense>
    </MotionConfig>
  );
}

// Keep the timer independent of animation speed and GPU frame rate.
function Progress({
  running,
  seconds,
  advance,
}: {
  running: boolean;
  seconds: number;
  advance: () => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const onAdvance = useEffectEvent(advance);
  useEffect(() => {
    if (!running) return;
    let timer = 0;
    let last = performance.now();
    function tick() {
      const now = performance.now();
      elapsed.current += now - last;
      last = now;
      const progress = Math.min(1, elapsed.current / (seconds * 1000));
      if (bar.current) bar.current.style.transform = "scaleX(" + progress + ")";
      if (progress >= 1) {
        clearInterval(timer);
        onAdvance();
      }
    }
    function sync() {
      clearInterval(timer);
      if (!document.hidden) {
        last = performance.now();
        timer = window.setInterval(tick, 60);
      }
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [running, seconds]);
  return (
    <div className="slide-progress" aria-hidden>
      <div ref={bar} />
    </div>
  );
}
function Player() {
  const { lang, t } = useLanguage();
  const search = useSearchParams();
  const reduced = useMotionPreference();
  const [manual, setManual] = useState<boolean | null>(null);
  const [hidden, setHidden] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [fromSaved, setFromSaved] = useState(() => search.get("from") === "saved");
  const [selected, setSelected] = useState("");
  const [ready, setReady] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const saved = slides({ bookmarks: useSaved(), presets: usePresets() });
  const useCollection = fromSaved && saved.length > 0;
  const list = useCollection ? saved : slides();
  const index = Math.max(
    0,
    list.findIndex((s) => s.id === selected),
  );
  const { id, item, name, settings: preset } = list[index];
  const settings = preset ?? sanitize(item, readSettings(item.slug));
  const seconds = slideDuration(useValue("slide-duration"));
  const paused = manual ?? reduced;
  const single = list.length === 1;
  function advance() {
    setSelected(list[(index + 1) % list.length].id);
  }
  const activate = useCallback(() => setReady(id), [id]);
  const title = t("Playlist", "รายการฉาย");
  const play = paused ? t("Play", "เล่น") : t("Pause", "หยุดชั่วคราว");
  const controls = hidden ? t("Show controls", "แสดงปุ่มควบคุม") : t("Hide controls", "ซ่อนปุ่มควบคุม");
  function previous() {
    setSelected(list[(index + list.length - 1) % list.length].id);
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (e.repeat || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || dialog.current?.open)
        return;
      if ((e.target as Element)?.closest("select,.language")) return;
      if (e.key === "Escape") setHidden(false);
      if (e.key.toLowerCase() === "h") setHidden((v) => !v);
      if (e.key === "ArrowRight") advance();
      if (e.key === "ArrowLeft") previous();
      if (e.code === "Space" && !(e.target as Element)?.closest("a,button")) {
        e.preventDefault();
        setManual(!paused);
      }
    }
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  });
  return (
    <main className={"show" + (hidden ? " show-clean" : "")}>
      <motion.div
        className="show-art"
        key={id}
        initial={{ opacity: reduced ? 1 : 0.15 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.48 }}
      >
        <Stage
          item={item}
          settings={settings}
          gesture={item.gesture[lang]}
          paused={paused || browsing}
          onReady={activate}
        />
      </motion.div>
      <header className="show-top">
        <Logo />
        <div className="tools">
          <LanguageMenu />
          <button
            className="open-playlist"
            onClick={() => {
              setBrowsing(true);
              dialog.current?.showModal();
              dialog.current
                ?.querySelector('[aria-current="true"]')
                ?.scrollIntoView({ block: "nearest" });
            }}
          >
            <GalleryHorizontalEnd size={17} />
            {title}
          </button>
        </div>
      </header>
      <div className="show-bottom">
        <div className="show-caption" aria-live="polite" aria-atomic="true">
          <div className="kicker">
            {String(index + 1).padStart(2, "0")} / {String(list.length).padStart(2, "0")}
            <span /> {preset ? item.title : item.gesture[lang]}
          </div>
          <h1 dir="auto">{name}</h1>
        </div>
        <div className="show-buttons">
          <button
            className="circle"
            onClick={previous}
            aria-label={t("Previous slide", "รายการก่อนหน้า")}
            disabled={single}
          >
            <ArrowLeft size={19} />
          </button>
          <button className="circle play-slide" onClick={() => setManual(!paused)} aria-label={play}>
            {paused ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
          </button>
          <button
            className="circle"
            onClick={advance}
            aria-label={t("Next slide", "รายการถัดไป")}
            disabled={single}
          >
            <ArrowRight size={19} />
          </button>
        </div>
        <Link
          className="open-slide"
          aria-label={t("Open experiment", "เปิดการทดลอง")}
          href={"/lab/" + item.slug + "/" + settingsQuery(item, settings)}
        >
          <span>{t("Open experiment", "เปิดการทดลอง")}</span>
          <ArrowUpRight size={18} />
        </Link>
      </div>
      <button
        className="circle hide-show"
        title={controls + " (H)"}
        aria-label={controls}
        onClick={() => setHidden(!hidden)}
      >
        {hidden ? <Eye size={19} /> : <EyeOff size={19} />}
      </button>
      {!single && (
        <Progress
          key={id + ":" + seconds}
          running={!paused && !browsing && ready === id}
          seconds={seconds}
          advance={advance}
        />
      )}
      <dialog className="playlist" ref={dialog} aria-label={title} onClose={() => setBrowsing(false)}>
        <div className="playlist-top">
          <button
            className="circle"
            aria-label={t("Close", "ปิด")}
            onClick={() => dialog.current?.close()}
          >
            <X size={17} />
          </button>
          <h2>{title}</h2>
          <label className="slide-interval">
            <Timer size={16} />
            {t("Time per slide", "เวลาต่อรายการ")}
            <select value={seconds} onChange={(e) => write("slide-duration", Number(e.target.value))}>
              {durations.map((n) => (
                <option key={n} value={n}>
                  {n} {t("seconds", "วินาที")}
                </option>
              ))}
            </select>
          </label>
          <div className="filters" role="group" aria-label={t("Source", "แหล่งที่มา")}>
            <button
              aria-pressed={!useCollection}
              onClick={() => {
                setFromSaved(false);
                setSelected("");
              }}
            >
              {t("All experiments", "ทุกการทดลอง")}
            </button>
            <button
              aria-pressed={useCollection}
              disabled={!saved.length}
              onClick={() => {
                setFromSaved(true);
                setSelected("");
              }}
            >
              {t("Saved", "บันทึกไว้")} ({saved.length})
            </button>
          </div>
        </div>
        <div className="playlist-items">
          {list.map((s, i) => (
            <button
              key={s.id}
              aria-current={i === index ? "true" : undefined}
              onClick={() => {
                setSelected(s.id);
                dialog.current?.close();
              }}
            >
              <Image width={68} height={44} alt="" src={"/posters/" + s.item.slug + ".webp"} />
              <span className="preset-name">
                <strong dir="auto">{s.name}</strong>
                {s.settings && <small>{s.item.title}</small>}
              </span>
              {i === index ? (
                <Play size={15} fill="currentColor" />
              ) : (
                <span className="queue-no">{String(i + 1).padStart(2, "0")}</span>
              )}
            </button>
          ))}
        </div>
      </dialog>
    </main>
  );
}
