"use client";

/** Вход в SQAT Quest со страницы курса (тестовая функция). */

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Icon } from "../Icon";

/** Прогресс читаем прямо из localStorage: хранилище игры тянет за собой все её вопросы. */
function progress(): string {
  try {
    const s = (JSON.parse(localStorage.getItem("yg-sqat-game") ?? "null") as { state?: { started?: boolean; done?: number[] } } | null)?.state;
    return s?.started ? String(s.done?.length ?? 0) : "";
  } catch {
    return "";
  }
}
const subscribe = (cb: () => void) => { window.addEventListener("storage", cb); return () => window.removeEventListener("storage", cb); };

export default function GameEntry() {
  const done = useSyncExternalStore(subscribe, progress, () => "");
  return (
    <Link href="/courses/sqat/game" prefetch={false} className="yg-st-game">
      <span className="yg-st-kicker">Игра</span>
      <b>SQAT Quest</b>
      <small>Лекции 1 и 2{done && ` · пройдено ${done} из 12 глав`}</small>
      <span className="yg-st-go">{done ? "Продолжить" : "Играть"}<Icon name="arrow-right" /></span>
    </Link>
  );
}
