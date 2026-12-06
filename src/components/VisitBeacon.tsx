"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Маячок посещений: сообщает серверу, какой раздел открыт, при каждом
 * переходе. Передаётся только путь раздела — без идентификаторов и cookie
 * (см. lib/visits.ts). Консоль владельца не считаем: это не посетители.
 */
export default function VisitBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    const body = JSON.stringify({ path: pathname });
    const send = () => {
      try {
        // sendBeacon переживает уход со страницы; где его нет — обычный запрос.
        if (!navigator.sendBeacon?.("/api/visit", new Blob([body], { type: "application/json" }))) {
          void fetch("/api/visit", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
        }
      } catch {
        /* счётчик необязателен */
      }
    };
    // Не в момент перехода: на телефоне запрос делил бы сеть и главный поток
    // с новой страницей. Отправляем, когда браузер свободен.
    // Не отменяем при уходе со страницы: быстрый переход дальше тоже визит.
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(send, { timeout: 3000 });
    else setTimeout(send, 1200);
  }, [pathname]);
  return null;
}
