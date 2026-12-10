"use client";

import { createElement, useCallback, useState } from "react";
import Image from "next/image";
import type { Locale } from "@/i18n/locale";
import styles from "./micro-landing.module.css";

const labels = {
  ru: "Объёмный логотип YeahGrind",
  kk: "YeahGrind 3D логотипі",
  en: "3D YeahGrind logo",
};

const poster = "/logo-yg-original-blue-tight.png";

export default function HeroLogo({ locale }: { locale: Locale }) {
  const [viewerReady, setViewerReady] = useState(false);
  const [modelReady, setModelReady] = useState(false);

  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const loadViewer = async () => {
    if (loading || viewerReady) return;
    setLoading(true); setFailed(false);
    try { await import("@google/model-viewer"); setViewerReady(true); }
    catch { setFailed(true); }
    finally { setLoading(false); }
  };

  const attachViewer = useCallback((element: (HTMLElement & { loaded?: boolean }) | null) => {
    if (!element) return;

    const showModel = () => setModelReady(true);
    const showPoster = () => {
      setModelReady(false);
      setViewerReady(false);
    };
    element.addEventListener("load", showModel);
    element.addEventListener("error", showPoster);
    if (element.loaded) showModel();
    return () => {
      element.removeEventListener("load", showModel);
      element.removeEventListener("error", showPoster);
    };
  }, []);

  return (
    <div className={styles.heroLogo}>
      {viewerReady && createElement("model-viewer", {
        src: "/landing/yeahgrind-logo.glb",
        alt: labels[locale],
        "camera-controls": true,
        "camera-orbit": "-24deg 77deg 105%",
        "disable-zoom": true,
        "disable-pan": true,
        "interaction-prompt": "none",
        "touch-action": "pan-y",
        ref: attachViewer,
      })}
      {!modelReady && <Image
        className={styles.heroLogoPoster}
        src={poster}
        width={955}
        height={712}
        sizes="(max-width: 700px) 72vw, 37vw"
        alt={labels[locale]}
        fetchPriority="high"
      />}
      {!viewerReady && <button type="button" className={styles.heroLogoActivate} disabled={loading} onClick={() => void loadViewer()}>
        {loading ? ({ ru: "Загружаем 3D…", en: "Loading 3D…", kk: "3D жүктелуде…" }[locale]) : failed ? ({ ru: "Повторить 3D", en: "Retry 3D", kk: "3D қайта жүктеу" }[locale]) : ({ ru: "Повернуть в 3D", en: "Explore in 3D", kk: "3D түрінде қарау" }[locale])}
      </button>}
    </div>
  );
}
