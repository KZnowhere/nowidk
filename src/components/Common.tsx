"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Check, ChevronDown, Dices, Globe, X, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { experiments, type Experiment } from "@/lib/catalog";
import { useLanguage, usePresets, useSaved, useSessionOnly, write } from "@/lib/preferences";

export function ClientSetup() {
  const { lang, t } = useLanguage();
  const sessionOnly = useSessionOnly();
  const [dismissed, dismiss] = useState(false);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {
        /* Private contexts may disable offline storage. */
      });
    }
  }, []);
  if (!sessionOnly || dismissed) return null;
  return (
    <div role="status" className="feedback storage-warning">
      {t(
        "Browser storage is unavailable. Changes last until you reload.",
        "เบราว์เซอร์บันทึกข้อมูลไม่ได้ การเปลี่ยนแปลงจะหายเมื่อโหลดหน้าใหม่",
      )}
      <button onClick={() => dismiss(true)} aria-label={t("Dismiss", "รับทราบ")}>
        <X size={16} />
      </button>
    </div>
  );
}

export function Logo() {
  return (
    <Link href="/" aria-label="NowIDK" className="wordmark">
      <span aria-hidden className="logo">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} style={{ transform: "rotate(" + i * 30 + "deg)" }} />
        ))}
      </span>
      NowIDK
    </Link>
  );
}

export function LanguageMenu() {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: Event) {
      if (!container.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return (
    <div
      className="language"
      ref={container}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        className="language-button"
        ref={trigger}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t("Language", "ภาษา") + " " + lang.toUpperCase()}
      >
        <Globe size={17} />
        <span>{lang.toUpperCase()}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="language-menu">
          {(["en", "th"] as const).map((code) => (
            <button
              key={code}
              lang={code}
              onClick={() => {
                write("lang", code);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              {code === "en" ? "English" : "ภาษาไทย"}
              {lang === code && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Surprise({ exclude }: { exclude?: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const title = t("Surprise me", "สุ่มการทดลอง");
  return (
    <button
      className="surprise"
      title={title}
      aria-label={title}
      onClick={() => {
        const possible = experiments.filter((e) => e.slug !== exclude);
        router.push("/lab/" + possible[Math.floor(Math.random() * possible.length)].slug + "/");
      }}
    >
      <Dices size={18} />
      <span>{title}</span>
    </button>
  );
}

export function Save({ item, extra = "" }: { item: Experiment; extra?: string }) {
  const saved = useSaved();
  const { t } = useLanguage();
  const active = saved.includes(item.slug);
  const title =
    (active ? t("Remove from saved", "นำออกจากรายการที่บันทึก") : t("Save", "บันทึก")) + " " + item.title;
  return (
    <button
      className={"save circle " + extra}
      title={title}
      aria-label={title}
      aria-pressed={active}
      onClick={() =>
        write("saved", active ? saved.filter((s) => s !== item.slug) : [...saved, item.slug])
      }
    >
      <Bookmark size={19} fill={active ? "currentColor" : "none"} />
    </button>
  );
}

export function Header({ saved }: { saved: boolean }) {
  const { t } = useLanguage();
  const about = useRef<HTMLDialogElement>(null);
  const count = useSaved().length + usePresets().length;
  return (
    <header className="site-head">
      <div className="wrap header-inner">
        <Logo />
        <nav aria-label={t("Main navigation", "เมนูหลัก")}>
          <Link href="/" aria-current={!saved ? "page" : undefined}>
            {t("Explore", "สำรวจ")}
          </Link>
          <Link href="/saved/" aria-current={saved ? "page" : undefined}>
            {t("Saved", "บันทึกไว้")}
            {count > 0 && <span className="count">{count}</span>}
          </Link>
          <Link href={saved && count ? "/show/?from=saved" : "/show/"}>
            {t("Slideshow", "เล่นต่อเนื่อง")}
          </Link>
          <button onClick={() => about.current?.showModal()}>{t("About", "เกี่ยวกับ")}</button>
        </nav>
        <div className="tools">
          <LanguageMenu />
          <span className="vert" />
          <Surprise />
        </div>
      </div>
      <dialog
        ref={about}
        aria-labelledby="about-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) about.current?.close();
        }}
      >
        <div className="about-body">
          <button
            className="circle"
            onClick={() => about.current?.close()}
            aria-label={t("Close", "ปิด")}
          >
            <X size={18} />
          </button>
          <h2 id="about-title">{t("About NowIDK", "เกี่ยวกับ NowIDK")}</h2>
          <p>
            {t(
              "NowIDK is a collection of interactive experiments by NowhereDEV. Turn equations into images, draw with light, or set a field of particles in motion.",
              "NowIDK คือพื้นที่ทดลองของ NowhereDEV ลองเปลี่ยนสมการเป็นภาพ วาดด้วยแสง หรือทำให้อนุภาคเคลื่อนไหว",
            )}
          </p>
          <p>
            {t(
              "Your bookmarks and settings stay in this browser when storage is available. A shared link includes the controls and palette. Drawings and camera angles stay in the current session.",
              "ถ้าเบราว์เซอร์อนุญาต รายการโปรดและค่าต่าง ๆ จะบันทึกไว้ในเครื่อง ลิงก์ที่แชร์มีค่าควบคุมและชุดสี ส่วนภาพวาดกับมุมกล้องจะอยู่เฉพาะรอบที่เปิดเล่น",
            )}
          </p>
          <p>
            {t(
              "Use arrow keys on a focused canvas to interact. In a lab, press Space to play or pause and F to toggle focus mode.",
              "เมื่อเลือกผืนภาพแล้ว ใช้ปุ่มลูกศรเพื่อโต้ตอบ ในหน้าการทดลอง กด Space เพื่อเล่นหรือหยุด และกด F เพื่อสลับโหมดเต็มจอ",
            )}
          </p>
          <a
            className="plain-link"
            href="https://github.com/KZnowhere/nowidk"
            rel="noreferrer"
            target="_blank"
          >
            GitHub <ArrowUpRight size={16} />
          </a>
        </div>
      </dialog>
    </header>
  );
}
