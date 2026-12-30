"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Download, Layers, Trash2, Upload, X } from "lucide-react";
import { findExperiment, settingsQuery, type Experiment, type Settings } from "@/lib/catalog";
import { readPresets, useLanguage, usePresets, useSessionOnly, write } from "@/lib/preferences";
import { exportPresets, importPresets, maxName, presetKey, type Preset } from "@/lib/presets";

function PresetName({ preset }: { preset: Preset }) {
  const item = findExperiment(preset.slug);
  return (
    <>
      <span className="swatch" style={{ background: item.palette[preset.values.palette] }} />
      <span className="preset-name">
        <strong dir="auto">{preset.name}</strong>
        <small>{item.title}</small>
      </span>
    </>
  );
}

export function PresetMenu({
  item,
  settings,
  apply,
}: {
  item: Experiment;
  settings: Settings;
  apply: (settings: Settings) => void;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [removing, setRemoving] = useState("");
  const [saved, setSaved] = useState("");
  const presets = usePresets().filter((p) => p.slug === item.slug);
  const sessionOnly = useSessionOnly();
  const title = t("Presets", "ชุดค่า");
  const current = { slug: item.slug, values: settings, name: name.trim() };
  const duplicate = presets.some((p) => presetKey(p) === presetKey(current));
  return (
    <>
      <button
        className="randomize presets-button"
        onClick={() => {
          dialog.current?.showModal();
          input.current?.focus();
        }}
      >
        <Layers size={16} />
        {title}
      </button>
      <dialog
        ref={dialog}
        className="preset-dialog"
        aria-label={title}
        onClose={() => {
          setName("");
          setRemoving("");
          setSaved("");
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
          <h2>{title}</h2>
          <p>
            {t(
              "Save the current sliders and palette on this device. Drawings and camera angles stay in the scene.",
              "บันทึกค่าตัวเลื่อนและชุดสีไว้ในเครื่องนี้ ภาพวาดและมุมกล้องจะอยู่เฉพาะในฉากที่เปิดอยู่",
            )}
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const latest = readPresets();
              if (!current.name || latest.some((p) => presetKey(p) === presetKey(current))) return;
              write("presets", [current, ...latest]);
              setSaved(current.name);
              setRemoving("");
              setName("");
              input.current?.focus();
            }}
          >
            <input
              ref={input}
              value={name}
              required
              maxLength={maxName}
              autoComplete="off"
              placeholder={t("Preset name", "ชื่อชุดค่า")}
              aria-label={t("Preset name", "ชื่อชุดค่า")}
              onChange={(e) => {
                setName(e.currentTarget.value);
                setSaved("");
              }}
            />
            <button className="primary" type="submit" disabled={!current.name || duplicate}>
              {t("Save", "บันทึก")}
            </button>
          </form>
          <div role="status" className="preset-note">
            {duplicate
              ? t("This name is already in use.", "ใช้ชื่อนี้แล้ว ลองตั้งชื่อใหม่")
              : saved
                ? (sessionOnly
                    ? t("Saved for this session only · ", "บันทึกชั่วคราวเฉพาะรอบนี้ · ")
                    : t("Saved ", "บันทึกแล้ว ")) + saved
                : ""}
          </div>
          {presets.map((p) => {
            const key = presetKey(p);
            return (
              <div className="preset-row" key={key}>
                {removing === key ? (
                  <>
                    <span className="confirm-name">
                      {t("Delete ", "ลบ ")}
                      {p.name}?
                    </span>
                    <button
                      className="danger"
                      onClick={() => {
                        write(
                          "presets",
                          readPresets().filter((row) => presetKey(row) !== key),
                        );
                        setRemoving("");
                        setSaved("");
                      }}
                    >
                      {t("Delete", "ลบ")}
                    </button>
                    <button onClick={() => setRemoving("")}>{t("Cancel", "ยกเลิก")}</button>
                  </>
                ) : (
                  <>
                    <button
                      className="preset-link"
                      aria-label={t("Apply ", "ใช้ ") + p.name}
                      onClick={() => {
                        apply(p.values);
                        dialog.current?.close();
                      }}
                    >
                      <PresetName preset={p} />
                    </button>
                    <button
                      className="remove-preset"
                      aria-label={t("Delete ", "ลบ ") + p.name}
                      onClick={() => setRemoving(key)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </dialog>
    </>
  );
}

export function PresetShelf({ presets }: { presets: Preset[] }) {
  const { t } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([exportPresets(presets)], { type: "application/json" }));
    link.download = "nowidk-presets.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  async function restore(file: File) {
    try {
      if (file.size > 2 * 1024 * 1024) throw Error("Too large");
      const text = await file.text();
      const result = importPresets(text, readPresets());
      if (result.added) write("presets", result.presets);
      setMessage(
        t(
          "Added " +
            result.added +
            " presets. Skipped " +
            result.skipped +
            " duplicate or invalid entries.",
          "เพิ่มแล้ว " + result.added + " ชุด ข้ามรายการที่ซ้ำหรือไม่ถูกต้อง " + result.skipped + " รายการ",
        ),
      );
    } catch {
      setMessage(
        t("Choose a NowIDK preset JSON file up to 2 MB.", "เลือกไฟล์ JSON ชุดค่าจาก NowIDK ขนาดไม่เกิน 2 MB"),
      );
    }
  }
  return (
    <section className="preset-shelf" aria-labelledby="shelf-label">
      <div className="shelf-header">
        <h2 id="shelf-label">{t("Presets", "ชุดค่า")}</h2>
        <input
          hidden
          type="file"
          ref={input}
          accept=".json,application/json"
          aria-label={t("Preset file", "ไฟล์ชุดค่า")}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) void restore(file);
          }}
        />
        <button onClick={() => input.current?.click()}>
          <Upload size={15} />
          {t("Import", "นำเข้า")}
        </button>
        {!!presets.length && (
          <button onClick={download}>
            <Download size={15} />
            {t("Export", "ส่งออก")}
          </button>
        )}
      </div>
      <div className="preset-note" role="status">
        {message}
      </div>
      {presets.length ? (
        <div className="shelf-list">
          {presets.map((p) => (
            <Link
              key={presetKey(p)}
              className="preset-link"
              href={"/lab/" + p.slug + "/" + settingsQuery(findExperiment(p.slug), p.values)}
            >
              <PresetName preset={p} />
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </div>
      ) : (
        <p>
          {t(
            "Open Presets in any experiment to save a look, or import your JSON file.",
            "กดชุดค่าในห้องทดลองเพื่อเก็บค่าที่ชอบ หรือนำเข้าจากไฟล์ JSON",
          )}
        </p>
      )}
    </section>
  );
}
