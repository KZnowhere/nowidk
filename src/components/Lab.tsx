"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Check,
  Download,
  Hand,
  Link2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { MotionConfig, motion } from "framer-motion";
import {
  categories,
  defaults,
  experiments,
  readLink,
  sanitize,
  settingsQuery,
  type Experiment,
  type Settings,
} from "@/lib/catalog";
import { notes } from "@/lib/notes";
import { readSettings, useLanguage, useMounted, useMotionPreference, write } from "@/lib/preferences";
import { LanguageMenu, Logo, Save } from "./Common";
import { PresetMenu } from "./Presets";
import ClipRecorder from "./ClipRecorder";
import Stage, { png, type Capture } from "./Stage";

export default function Lab({ item }: { item: Experiment }) {
  const mounted = useMounted();
  const placeholder = (
    <main className="loading">
      <h1>{item.title}</h1>
    </main>
  );
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={placeholder}>{mounted ? <Player item={item} /> : placeholder}</Suspense>
    </MotionConfig>
  );
}

function Player({ item }: { item: Experiment }) {
  const { lang, t } = useLanguage();
  const next =
    experiments[(experiments.findIndex((e) => e.slug === item.slug) + 1) % experiments.length];
  const reduced = useMotionPreference();
  // During client navigation the next route is known before location.search changes.
  const search = useSearchParams();
  const [settings, setSettings] = useState<Settings>(
    () => readLink(item, search.toString()) ?? sanitize(item, readSettings(item.slug)),
  );
  const [manual, setManual] = useState<boolean | null>(null);
  const paused = manual ?? reduced;
  const [revision, setRevision] = useState(0);
  const [focus, setFocus] = useState(false);
  const [ready, setReady] = useState(false);
  const [feedback, setFeedback] = useState<"copied" | "failed" | null>(null);
  const [shareURL, setShareURL] = useState("");
  const fallback = useRef<HTMLDialogElement>(null);
  const exportFrame = useRef<Capture | null>(null);
  const activate = useCallback(() => setReady(true), []);
  const togglePause = useCallback(() => setManual(!paused), [paused]);
  const playLabel = paused ? t("Play", "เล่น") : t("Pause", "หยุดชั่วคราว");
  const focusLabel = focus ? t("Exit focus mode", "ออกจากโหมดเต็มจอ") : t("Focus mode", "โหมดเต็มจอ");
  const downloadLabel = t("Download PNG", "บันทึก PNG");
  const shareLabel = t("Copy link", "คัดลอกลิงก์");

  function update(nextValues: Settings) {
    const valid = sanitize(item, nextValues);
    setSettings(valid);
    write("lab:" + item.slug, valid);
    // After editing a shared preset, reload should restore the new local values.
    if (location.search) history.replaceState(history.state, "", location.pathname);
  }
  function restart() {
    setReady(false);
    setRevision((v) => v + 1);
  }
  function shuffle() {
    const result: Settings = { palette: Math.floor(Math.random() * 3) };
    for (const control of item.controls)
      result[control.key] = control.min + Math.random() * (control.max - control.min);
    update(result);
  }
  async function share() {
    const url = location.origin + location.pathname + settingsQuery(item, settings);
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("copied");
    } catch {
      setShareURL(url);
      fallback.current?.showModal();
    }
  }
  async function download() {
    try {
      if (!exportFrame.current) return;
      const blob = await png(exportFrame.current());
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "nowidk-" + item.slug + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      setFeedback("failed");
    }
  }
  useEffect(() => {
    if (!feedback) return;
    const id = setTimeout(() => setFeedback(null), 2400);
    return () => clearTimeout(id);
  }, [feedback]);
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (event.key === "Escape") {
        setFocus(false);
        return;
      }
      if ((event.target as Element)?.closest("a,button,input")) return;
      if (event.code === "Space") {
        event.preventDefault();
        togglePause();
      }
      if (event.key.toLowerCase() === "f") setFocus((v) => !v);
    }
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, [togglePause]);

  return (
    <main className={"lab" + (focus ? " focus-mode" : "")}>
      <header className="lab-header">
        <Logo />
        <span className="vert" />
        <Link className="back" href="/">
          <ArrowLeft size={17} />
          {t("Explore", "สำรวจ")}
        </Link>
        <div className="tools">
          <LanguageMenu />
          <button aria-label={shareLabel} title={shareLabel} className="share" onClick={share}>
            {feedback === "copied" ? <Check size={17} /> : <Link2 size={17} />}
            <span>{shareLabel}</span>
          </button>
          <button
            aria-label={downloadLabel}
            title={downloadLabel}
            className="primary"
            onClick={download}
            disabled={!ready}
          >
            <Download size={17} />
            <span>{downloadLabel}</span>
          </button>
        </div>
      </header>
      <div className="studio">
        <section className="viewfinder" aria-label={item.title}>
          <Stage
            key={revision}
            item={item}
            settings={settings}
            paused={paused}
            gesture={item.gesture[lang]}
            captureRef={exportFrame}
            onReady={activate}
          />
          <div className="hint">
            <Hand size={15} />
            {item.gesture[lang]}
          </div>
          <div className="transport">
            <button title={playLabel + " (Space)"} aria-label={playLabel} onClick={togglePause}>
              {paused ? (
                <Play size={17} fill="currentColor" />
              ) : (
                <Pause size={17} fill="currentColor" />
              )}
            </button>
            <button
              title={t("Restart scene", "เริ่มภาพใหม่")}
              aria-label={t("Restart scene", "เริ่มภาพใหม่")}
              onClick={restart}
            >
              <RotateCcw size={18} />
            </button>
            <ClipRecorder source={exportFrame} slug={item.slug} ready={ready} />
            <span className="vert" />
            <button
              title={focusLabel + " (F)"}
              aria-label={focusLabel}
              aria-pressed={focus}
              onClick={() => setFocus((v) => !v)}
            >
              {focus ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </section>
        <motion.aside
          initial={{ opacity: 0.64 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <div className="lab-intro">
            <Save item={item} />
            <span className="kicker">{categories[item.category][lang]}</span>
            <h1>{item.title}</h1>
            <p>{item.description[lang]}</p>
            <details className="notes">
              <summary>
                {t("How it works", "หลักการทำงาน")}
                <ChevronDown size={14} />
              </summary>
              <p>{notes[item.slug][lang]}</p>
            </details>
          </div>
          <section className="parameters" aria-label={t("Controls", "ปรับค่า")}>
            <div className="parameters-title">
              <SlidersHorizontal size={16} />
              <h2>{t("Controls", "ปรับค่า")}</h2>
              <button
                className="reset"
                onClick={() => {
                  update(defaults(item));
                  restart();
                }}
              >
                {t("Reset all", "คืนค่าเริ่มต้น")}
              </button>
            </div>
            {item.controls.map((control) => {
              const { key, min, max, step } = control;
              const value = settings[key];
              const position = (100 * (value - min)) / (max - min) + "%";
              return (
                <label className="parameter" key={key}>
                  <span>{control.label[lang]}</span>
                  <output>{value}</output>
                  <input
                    type="range"
                    aria-label={control.label[lang]}
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, var(--accent) " +
                        position +
                        ", #34363d " +
                        position +
                        ")",
                    }}
                    onChange={(event) => update({ ...settings, [key]: event.target.valueAsNumber })}
                  />
                </label>
              );
            })}
            <div className="palette" role="group" aria-label={t("Color palette", "ชุดสี")}>
              <span>{t("Color palette", "ชุดสี")}</span>
              {item.palette.map((color, i) => (
                <button
                  key={color}
                  aria-label={t("Palette ", "ชุดสี ") + (i + 1)}
                  aria-pressed={settings.palette === i}
                  onClick={() => update({ ...settings, palette: i })}
                >
                  <span style={{ background: color }}>
                    {settings.palette === i && <Check size={15} />}
                  </span>
                </button>
              ))}
            </div>
            <div className="parameter-actions">
              <button className="randomize" onClick={shuffle}>
                <Shuffle size={16} />
                {t("Randomize", "สุ่มค่า")}
              </button>
              <PresetMenu item={item} settings={settings} apply={update} />
            </div>
          </section>
          <Link className="next-experiment" href={"/lab/" + next.slug + "/"}>
            <span>
              {t("Next experiment", "การทดลองถัดไป")}
              <strong>{next.title}</strong>
            </span>
            <ArrowRight size={20} />
          </Link>
        </motion.aside>
      </div>
      {feedback && (
        <div role="status" className="feedback">
          {feedback === "copied"
            ? t("Link copied with current settings", "คัดลอกลิงก์พร้อมค่าที่ตั้งไว้แล้ว")
            : t("Could not export the image", "บันทึกรูปภาพไม่ได้")}
        </div>
      )}
      <dialog ref={fallback} aria-label={shareLabel}>
        <div className="about-body">
          <button
            className="circle"
            onClick={() => fallback.current?.close()}
            aria-label={t("Close", "ปิด")}
          >
            <X size={17} />
          </button>
          <h2>{shareLabel}</h2>
          <input
            aria-label={shareLabel}
            value={shareURL}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </div>
      </dialog>
    </main>
  );
}
