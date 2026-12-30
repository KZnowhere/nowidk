"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Download, Square, Video, X } from "lucide-react";
import { clipLimit, clipFormat, recordClip, type Clip } from "@/lib/recorder";
import { useLanguage } from "@/lib/preferences";
import type { Capture } from "./Stage";

export default function ClipRecorder({
  source,
  slug,
  ready,
}: {
  source: RefObject<Capture | null>;
  slug: string;
  ready: boolean;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<Clip | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [problem, setProblem] = useState<"unsupported" | "failed" | null>(null);
  const [start, setStart] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const label = start ? t("Stop recording", "หยุดบันทึก") : t("Record MP4", "บันทึกวิดีโอ MP4");
  useEffect(() => () => active.current?.cancel(), []);
  useEffect(() => {
    if (!start) return;
    const interval = setInterval(() => setElapsed(Math.floor((performance.now() - start) / 1000)), 250);
    return () => clearInterval(interval);
  }, [start]);
  useEffect(() => {
    if (!result && !problem) return;
    dialog.current?.showModal();
    return () => {
      if (result) URL.revokeObjectURL(result);
    };
  }, [result, problem]);
  function record() {
    if (active.current) {
      active.current.stop();
      return;
    }
    const format = clipFormat();
    if (!format) {
      setProblem("unsupported");
      return;
    }
    try {
      active.current = recordClip(
        format,
        () => source.current?.(),
        (blob) => {
          active.current = null;
          setStart(0);
          if (!blob) setProblem("failed");
          else setResult(URL.createObjectURL(blob));
        },
      );
      setElapsed(0);
      setStart(performance.now());
    } catch {
      setProblem("failed");
    }
  }
  return (
    <>
      <button
        className={start ? "recording" : "record"}
        disabled={!ready && !start}
        title={start ? label : label + " · " + clipLimit + "s"}
        aria-label={label}
        onClick={record}
      >
        {start ? (
          <>
            <Square size={14} fill="currentColor" />
            <span>
              0:{String(Math.min(clipLimit, elapsed)).padStart(2, "0")} / 0:{clipLimit}
            </span>
          </>
        ) : (
          <Video size={19} />
        )}
      </button>
      {createPortal(
        <dialog
          className="clip-dialog"
          ref={dialog}
          aria-label={t("MP4 clip", "คลิป MP4")}
          onClose={() => {
            setResult(null);
            setProblem(null);
          }}
        >
          <div className="about-body">
            <button
              className="circle"
              aria-label={t("Close", "ปิด")}
              onClick={() => dialog.current?.close()}
            >
              <X size={17} />
            </button>
            <h2>{t("MP4 clip", "คลิป MP4")}</h2>
            {result ? (
              <>
                <video
                  src={result}
                  playsInline
                  muted
                  controls
                  loop
                  aria-label={t("Clip preview", "ตัวอย่างคลิป")}
                />
                <a href={result} download={"nowidk-" + slug + ".mp4"} className="primary">
                  <Download size={17} />
                  {t("Download MP4", "ดาวน์โหลด MP4")}
                </a>
              </>
            ) : (
              <p>
                {problem === "unsupported"
                  ? t(
                      "This browser can’t record MP4. You can still save an image with Download PNG.",
                      "เบราว์เซอร์นี้ไม่รองรับการอัด MP4 คุณยังบันทึกภาพ PNG ได้",
                    )
                  : t(
                      "Recording failed. Try a shorter clip or save a PNG.",
                      "บันทึกวิดีโอไม่สำเร็จ ลองอัดคลิปให้สั้นลงหรือบันทึกเป็น PNG",
                    )}
              </p>
            )}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
