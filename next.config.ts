import type { NextConfig } from "next";

/**
 * Id сборки. Уезжает в ?v= при регистрации service worker: каждая сборка
 * получает свой кэш, поэтому пользователи не залипают на старом бандле.
 * В dev остаётся стабильным, чтобы воркер не пересоздавался на каждый шаг.
 */
const BUILD_ID =
  process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 8) ??
  (process.env.NODE_ENV === "production"
    ? Date.now().toString(36)
    : "dev");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  deploymentId: process.env.NODE_ENV === "production" ? BUILD_ID : undefined,
  // Keep hot responses in a small LRU; the disk cache remains available.
  cacheMaxMemorySize: 8 * 1024 * 1024,

  // Круглая кнопка «N» dev-режима сидит в левом нижнем углу страницы — и на
  // телефонной ширине садится ровно на первый пункт нижней навигации,
  // закрывая «Главную». В проде её нет, в dev она только мешает: ошибки
  // всё равно всплывают оверлеем, статус компиляции виден в терминале.
  devIndicators: false,

  // Заголовок с версией Next — бесплатная подсказка тому, кто ищет
  // уязвимости под конкретный релиз. Пользы от него нет никакой.
  poweredByHeader: false,

  env: {
    NEXT_PUBLIC_BUILD_ID: BUILD_ID,
  },

  experimental: {
    /**
     * Точечные импорты вместо целых пакетов. framer-motion и lucide-подобные
     * библиотеки тянут за собой весь индекс, даже если нужен один компонент;
     * на телефоне это лишние сотни килобайт разбора JS в самый неудачный
     * момент — при первом запуске.
     */
    optimizePackageImports: ["framer-motion", "zustand"],
    /**
     * Сколько роутер держит предзагруженную статическую страницу (сек).
     * Статические страницы одинаковы для всех и меняются только с новой
     * сборкой, поэтому держим долго: переход по меню идёт без сети
     * (см. components/RoutePrefetch). По умолчанию было 5 минут.
     */
    staleTimes: { static: 1800, dynamic: 180 },
  },

  async redirects() {
    // Страницы старого дизайна убраны — ведём старые ссылки в новые разделы.
    const gone: [string, string][] = [
      ["/settings/study", "/profile"], ["/personalization", "/profile"],
      ["/calendar", "/schedule"], ["/today", "/schedule"], ["/manage", "/schedule"],
      ["/progress", "/courses"], ["/challenge30", "/courses"], ["/shop", "/profile"], ["/app", "/profile"],
      ["/team", "/profile"], ["/team/:key", "/profile"], ["/community", "/feed"],
      ["/ordinary", "/schedule"], ["/versions", "/profile"], ["/events/all", "/courses"],
    ];
    return [
      ...gone.map(([source, destination]) => ({ source, destination, permanent: false })),
      ...["module", "test"].map(prefix => ({
        source: `/events/network-final/${prefix}-:set.txt`,
        destination: `/events/courses/computer-networks/practice/${prefix}-:set`,
        permanent: false,
      })),
    ];
  },

  async headers() {
    return [
      {
        // sw.js нельзя кэшировать надолго — иначе браузер до суток не заметит
        // новый воркер и обновление не прилетит. no-cache = всегда перепроверять.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        // Манифест меняется редко, но не «никогда»: сутки кэша + фоновая
        // ревалидация — компромисс между установкой без задержки и тем,
        // чтобы новые ярлыки доезжали до уже установленного приложения.
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
          { key: "Content-Type", value: "application/manifest+json" },
        ],
      },
      // Иконки, лого и картинки персонажа: имена файлов стабильные, а
      // содержимое меняется раз в полгода — держим в кэше долго, но с
      // фоновой ревалидацией. Перечислены явно, без regex в source:
      // синтаксис шаблонов у Next менялся между мажорами, а простые пути
      // работают одинаково во всех версиях.
      ...[
        "/icon-192.png",
        "/icon-512.png",
        "/icon-maskable-512.png",
        "/apple-icon.png",
        "/favicon.png",
        "/logo.png",
        "/logo-white.png",
        "/characters/:path*",
        "/shots/:path*",
        "/yeahmusic/:path*",
      ].map((source) => ({
        source,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=2592000",
          },
        ],
      })),
      {
        // Базовая гигиена заголовков. Ничего экзотического — только то, что
        // не может сломать работающее приложение.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
    ];
  },
};

export default nextConfig;
