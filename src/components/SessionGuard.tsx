"use client";

import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { needsLogin } from "@/lib/publicPaths";

/**
 * Проверка входа в браузере.
 *
 * При сбое сети service worker может выдать сохранённую оболочку в обход
 * серверного редиректа. После восстановления связи проверяем вход здесь.
 *
 * Авторизованную сессию берём из общего SessionProvider без второго запроса.
 * Его «unauthenticated» перепроверяем: такое состояние бывает и при обрыве
 * сети. Уводим только по успешному ответу сервера «сессии нет».
 */
export default function SessionGuard() {
  const { status } = useSession();
  const path = usePathname();
  useEffect(() => {
    if (status !== "unauthenticated") return;
    const { pathname, search } = window.location;
    if (!needsLogin(pathname) || pathname === "/offline") return;
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : undefined))
      .then((session) => {
        if (cancelled || session === undefined || session?.user) return;
        window.location.replace(`/login?callbackUrl=${encodeURIComponent(pathname + search)}`);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [path, status]);
  return null;
}
