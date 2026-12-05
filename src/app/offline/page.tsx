import type { Metadata } from "next";
import { ygFonts } from "@/components/yg/fonts";
import Offline from "./Offline";

export const metadata: Metadata = { title: "Нет сети — YeahGrind" };

/**
 * Экран, который отдаёт service worker, когда сети нет, а нужной страницы
 * ещё нет в кэше. Подпись и кнопки — обычная разметка и видны даже без
 * скриптов; ASCII-сцена «OFFLINE» лишь украшает.
 */
export default function OfflinePage() {
  return <div className={ygFonts}><Offline /></div>;
}
