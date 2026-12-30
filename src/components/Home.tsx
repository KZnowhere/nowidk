"use client";

import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Hand,
  LayoutGrid,
  List,
  Pause,
  Play,
  Search,
  X,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  categories,
  defaults,
  featured,
  filterCatalog,
  type Category,
  type Experiment,
} from "@/lib/catalog";
import { PresetShelf } from "./Presets";
import {
  useLanguage,
  useSaved,
  usePresets,
  useView,
  write,
  useMotionPreference,
} from "@/lib/preferences";
import { Header, Save } from "./Common";
import Stage from "./Stage";

function Featured() {
  const { lang, t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [manual, setManual] = useState<boolean | null>(null);
  const reduced = useMotionPreference();
  const paused = manual ?? reduced;
  const item = featured[index];
  const settings = useMemo(() => defaults(item), [item]);
  const move = (dir: number) => setIndex((i) => (i + dir + featured.length) % featured.length);
  const action = paused ? t("Play", "เล่น") : t("Pause", "หยุดชั่วคราว");
  return (
    <section className="hero" aria-label={t("Featured experiments", "การทดลองแนะนำ")}>
      <div className="ambient" aria-hidden />
      <div className="wrap hero-inner">
        <div key={item.slug} className={"art art-" + item.slug}>
          <Stage item={item} settings={settings} paused={paused} gesture={item.gesture[lang]} preview />
        </div>
        <div className="hero-intro">
          <div className="kicker">
            <Sparkles size={15} />
            {t("Featured experiment", "การทดลองแนะนำ")}
          </div>
          <motion.div
            aria-live="polite"
            key={item.slug}
            initial={{ opacity: 0.75, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32 }}
            className="feature-copy"
          >
            <h1>{item.title}</h1>
            <p>{item.description[lang]}</p>
          </motion.div>
          <div className="actions">
            <Link href={"/lab/" + item.slug + "/"} className="primary">
              {t("Open experiment", "เปิดการทดลอง")}
              <ArrowUpRight size={19} />
            </Link>
            <Save item={item} />
          </div>
        </div>
        <div className="hero-controls">
          <div className="pager">
            <button
              className="circle"
              onClick={() => move(-1)}
              aria-label={t("Previous experiment", "การทดลองก่อนหน้า")}
            >
              <ArrowLeft size={18} />
            </button>
            <button
              className="circle"
              onClick={() => move(1)}
              aria-label={t("Next experiment", "การทดลองถัดไป")}
            >
              <ArrowRight size={18} />
            </button>
            <div className="progress">
              <span>{"0" + (index + 1)}</span>
              <div className="track">
                <motion.i
                  animate={{ x: index * 100 + "%" }}
                  style={{ width: 100 / featured.length + "%" }}
                  transition={{ type: "spring", stiffness: 270, damping: 31 }}
                />
              </div>
              <span>{"0" + featured.length}</span>
            </div>
          </div>
          <div className="gesture">
            <Hand size={15} />
            {item.gesture[lang]}
          </div>
          <button
            className="pause circle"
            title={action}
            aria-label={action}
            onClick={() => setManual(!paused)}
          >
            {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
          </button>
        </div>
      </div>
    </section>
  );
}

function Card({ item }: { item: Experiment }) {
  const { lang } = useLanguage();
  return (
    <article className="card">
      <Link href={"/lab/" + item.slug + "/"} prefetch={false}>
        <div className="cover">
          <Image alt="" width={896} height={560} src={"/posters/" + item.slug + ".webp"} />
        </div>
        <div className="caption">
          <div>
            <h2>{item.title}</h2>
            <span>{categories[item.category][lang]}</span>
          </div>
          <p>{item.description[lang]}</p>
          <ArrowUpRight size={20} />
        </div>
      </Link>
      <Save item={item} extra="card-save" />
    </article>
  );
}

function Gallery({ saved }: { saved: boolean }) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<"all" | Category>("all");
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const view = useView();
  const bookmarks = useSaved();
  const presets = usePresets();
  const items = filterCatalog(filter, query, saved ? bookmarks : undefined);
  const empty = saved && !bookmarks.length;
  return (
    <section className="wrap gallery" aria-label={t("Experiments", "การทดลอง")}>
      {saved && (
        <h1>
          {t("Saved", "บันทึกไว้")}
          <span>{bookmarks.length + presets.length}</span>
        </h1>
      )}
      {saved && <PresetShelf presets={presets} />}
      {saved && !!presets.length && !empty && (
        <h2 className="bookmarks-title">{t("Bookmarks", "บุ๊กมาร์ก")}</h2>
      )}
      {!empty && (
        <div className="toolbar">
          <div className="filters" role="group" aria-label={t("Categories", "หมวดหมู่")}>
            {(["all", ...Object.keys(categories)] as ("all" | Category)[]).map((key) => (
              <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {key === "all" ? t("All", "ทั้งหมด") : categories[key][lang]}
              </button>
            ))}
          </div>
          <div className="gallery-tools">
            <div className="search">
              <Search size={17} />
              <input
                ref={search}
                type="search"
                aria-label={t("Search experiments", "ค้นหาการทดลอง")}
                placeholder={t("Search experiments", "ค้นหาการทดลอง")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  aria-label={t("Clear search", "ล้างการค้นหา")}
                  onClick={() => {
                    setQuery("");
                    search.current?.focus();
                  }}
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="layout-switch">
              <button
                aria-label={t("Grid view", "แบบตาราง")}
                aria-pressed={view === "grid"}
                onClick={() => write("view", "grid")}
              >
                <LayoutGrid size={17} />
              </button>
              <button
                aria-label={t("List view", "แบบรายการ")}
                aria-pressed={view === "list"}
                onClick={() => write("view", "list")}
              >
                <List size={19} />
              </button>
            </div>
          </div>
        </div>
      )}
      <div className={"collection " + view}>
        {items.map((item) => (
          <Card key={item.slug} item={item} />
        ))}
      </div>
      {!items.length && !(empty && presets.length) && (
        <div className="empty" role="status">
          {empty ? (
            <>
              <Bookmark />
              <h2>{t("Nothing saved yet", "ยังไม่มีรายการที่บันทึกไว้")}</h2>
              <p>
                {t(
                  "Use the bookmark on an experiment to keep it here.",
                  "กดไอคอนบุ๊กมาร์กเพื่อเก็บการทดลองไว้ที่นี่",
                )}
              </p>
              <Link className="primary" href="/">
                {t("Explore experiments", "สำรวจการทดลอง")}
                <ArrowRight size={17} />
              </Link>
            </>
          ) : (
            <>
              <Search />
              <h2>{t("No experiments found", "ไม่พบการทดลอง")}</h2>
              <button
                className="plain-link"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                {t("Clear filters", "ล้างตัวกรอง")}
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
export function Home({ saved = false }: { saved?: boolean }) {
  return (
    <MotionConfig reducedMotion="user">
      <Header saved={saved} />
      <main>
        {!saved && <Featured />}
        <Gallery saved={saved} />
      </main>
      <footer className="wrap">
        <span>NowIDK by NowhereDEV</span>
        <a href="https://github.com/KZnowhere/nowidk" target="_blank" rel="noreferrer">
          GitHub <ArrowUpRight size={15} />
        </a>
      </footer>
    </MotionConfig>
  );
}
