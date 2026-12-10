"use client";

import { useState } from "react";
import { renderWallpaper, saveWallpaper, type WallDevice, type WallTheme } from "@/lib/yg/wallpaper";
import { haptic } from "@/lib/haptics";
import { useYgStore } from "@/store/useYgStore";
import { useYg } from "./state";

/** «Обои с расписанием»: тёмные или светлые, сразу в «Сохранить изображение» на телефоне. */
export default function WallpaperButtons() {
  const elective = useYgStore((s) => s.elective);
  const { toast } = useYg();
  const { isMob } = useYg();
  const [device, setDevice] = useState<WallDevice>(isMob ? "phone" : "desktop");
  const [busy, setBusy] = useState<WallTheme | null>(null);
  const make = async (theme: WallTheme) => {
    if (busy) return;
    setBusy(theme); haptic();
    try {
      const root = document.querySelector(".yg") ?? document.body;
      const font = getComputedStyle(root).fontFamily || "system-ui, sans-serif";
      await document.fonts?.ready;
      await saveWallpaper(await renderWallpaper(elective, theme, font, device), device === "desktop" ? "yeahgrind-raspisanie-pc.png" : "yeahgrind-raspisanie.png");
      haptic("success");
    } catch { toast("Не получилось сохранить картинку"); }
    finally { setBusy(null); }
  };
  return (
    <>
    <div className="ym-plan ym-wall-dev" role="tablist" aria-label="Для какого устройства">
      <span className="ym-plan-ind" aria-hidden="true" style={{ width: "calc(50% - 3px)", transform: device === "desktop" ? "translateX(100%)" : "none" }} />
      <button role="tab" aria-selected={device === "phone"} onClick={() => { haptic(); setDevice("phone"); }}>Телефон</button>
      <button role="tab" aria-selected={device === "desktop"} onClick={() => { haptic(); setDevice("desktop"); }}>Компьютер</button>
    </div>
    <div className={"ym-wall " + device}>
      <button className="ym-wall-b dark" disabled={!!busy} onClick={() => void make("dark")}><span className="ym-wall-prev" aria-hidden="true"><i /><i /><i /></span>{busy === "dark" ? "Готовим…" : "Тёмные"}</button>
      <button className="ym-wall-b light" disabled={!!busy} onClick={() => void make("light")}><span className="ym-wall-prev" aria-hidden="true"><i /><i /><i /></span>{busy === "light" ? "Готовим…" : "Светлые"}</button>
    </div>
    </>
  );
}
