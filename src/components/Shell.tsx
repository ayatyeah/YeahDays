"use client";
import "./app-experience.css";

/**
 * Обёртка страниц. Новый интерфейс (src/app/(yg), /login, /onboarding) рисует
 * свой каркас; оставшиеся старые страницы (аккаунт, регистрация, юридические,
 * админка) пока показываются без общей навигации — их переделают в новом дизайне.
 */
export default function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh">{children}</div>;
}
