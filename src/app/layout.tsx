import { AppModeProvider } from "@/components/AppModeProvider";
import OrdinaryRuntime from "@/components/OrdinaryRuntime";
import type { Metadata, Viewport } from "next";
import { Inter, Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import "@/components/final/final.css";
import "@/components/final/studio.css";
import "@/components/final/prime.css";
import { ygFonts } from "@/components/yg/fonts";
import Shell from "@/components/Shell";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import ErrorBoundary from "@/components/ErrorBoundary";
import AuthProvider from "@/components/AuthProvider";
import ThemeApplier from "@/components/ThemeApplier";
import SessionGuard from "@/components/SessionGuard";
import { PERFORMANCE_INIT_SCRIPT } from "@/lib/clientPerformance";
import "@/components/final/performance.css";

/**
 * Ставим data-theme ДО гидрации React — иначе у вернувшегося пользователя
 * со светлой темой на долю секунды мелькнёт тёмная (дефолт стора), пока
 * зустанд не восстановит значение из localStorage. Ключ и форма записи
 * должны совпадать с persist-конфигом useThemeStore.
 */
const THEME_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem('yeahdays-theme');var theme=raw?JSON.parse(raw).state.theme:'dark';document.documentElement.setAttribute('data-theme',theme==='dark'?'dark':'light');}catch(e){}})();`;

/**
 * Запуск с ярлыка на домашнем экране всегда открывает расписание. Ярлык,
 * добавленный до 5 декабря 2026, хранит старый start_url (/app, раньше
 * /today), а iOS его не обновляет. Сами /app и /today живы (учебный план),
 * поэтому уводим только первую страницу сессии в режиме приложения:
 * переходы по ссылкам внутри открывают их как обычно. Скрипт стоит до
 * разметки, так что старый экран не успевает мелькнуть.
 */
const LAUNCH_SCRIPT = `(function(){try{var s=sessionStorage,k='yg-launched';if(s.getItem(k))return;s.setItem(k,'1');var app=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(app&&/^\\/(app|today)\\/?$/.test(location.pathname))location.replace('/schedule');}catch(e){}})();`;

/**
 * Язык, отличный от русского, переводится на странице уже после отрисовки
 * (см. src/i18n/DomTranslator.tsx). Чтобы человек не видел, как русский
 * текст на глазах сменяется казахским, экран на это мгновение скрыт; через
 * 2,5 секунды он показывается в любом случае — даже если словарь не пришёл.
 * Ключ хранилища — LOCALE_KEY из src/i18n/locale.ts.
 */

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const reader = Source_Serif_4({ subsets: ["latin", "cyrillic"], variable: "--font-reader", display: "swap", preload: false });

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

/** Основной адрес сайта: от него строятся абсолютные ссылки в превью и sitemap. */
const SITE = "https://yeahgrind.site";

export const metadata: Metadata = {
  // Без metadataBase относительный путь картинки превью остаётся
  // относительным, и мессенджеры её не показывают.
  metadataBase: new URL(SITE),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "YeahGrind",
    locale: "en_US",
    title: "YeahGrind — Make learning a practice",
    description: "A personal study plan, focused sessions and progress you can see.",
    images: [{ url: "/og-final.png?v=original-yg", width: 1200, height: 630, alt: "YeahGrind — Make learning a practice" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "YeahGrind — Make learning a practice",
    description: "A personal study plan, focused sessions and progress you can see.",
    images: ["/og-final.png?v=original-yg"],
  },
  applicationName: "YeahGrind",
  title: "YeahGrind — Make learning a practice",
  description:
    "Turn your learning goal into concrete exercises, focused practice and personal progress.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    // Keep content below the iOS status bar instead of under its translucent edge.
    statusBarStyle: "default",
    title: "YeahGrind",
    // Заставки при запуске с домашнего экрана: без них iOS показывает
    // белый лист до первого кадра. Картинка подбирается по точным
    // размерам экрана — iPhone SE … 16 Pro Max, портрет.
    startupImage: [
      {
        url: "/splash/1320x2868-final.png?v=original-yg",
        media: "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/1290x2796-final.png?v=original-yg",
        media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/1284x2778-final.png?v=original-yg",
        media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/1242x2688-final.png?v=original-yg",
        media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/1206x2622-final.png?v=original-yg",
        media: "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/1179x2556-final.png?v=original-yg",
        media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/1170x2532-final.png?v=original-yg",
        media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/1125x2436-final.png?v=original-yg",
        media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/828x1792-final.png?v=original-yg",
        media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
      {
        url: "/splash/750x1334-final.png?v=original-yg",
        media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
    ],
  },
  // На iOS автоопределение превращает числа в телефонные ссылки — в
  // приложении про XP и стрики это выглядит как баг.
  formatDetection: { telephone: false, date: false, address: false },
  other: {
    // современный аналог apple-mobile-web-app-capable; Android и десктоп
    // ориентируются именно на него
    "mobile-web-app-capable": "yes",
  },
  // Суффикс -yg2 в именах иконок: iOS и Safari кэшируют файл по адресу и
  // после смены картинки продолжали показывать старую даже у заново
  // добавленного ярлыка. Новое имя — единственный надёжный сброс.
  icons: {
    icon: [
      { url: "/favicon-yg2.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192-yg2.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512-yg2.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-icon-yg2.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0D",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  // под вырез и домашнюю полосу: контент рисуется во весь экран, отступы
  // добавляем сами через env(safe-area-inset-*)
  viewportFit: "cover",
  // клавиатура сжимает контент, а не наезжает на него: поля ввода в
  // модалках перестают прятаться под ней
  interactiveWidget: "resizes-content",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // suppressHydrationWarning — data-theme ставится инлайн-скриптом ДО
  // гидрации (см. THEME_INIT_SCRIPT), поэтому серверный HTML и первый
  // клиентский рендер этого атрибута расходятся намеренно; это ожидаемо
  // и не патчится React, но без флага заливает консоль лишним варнингом.
  return (
    <html lang="en" className={`${ygFonts} ${inter.variable} ${manrope.variable} ${reader.variable}`} suppressHydrationWarning>
      <body>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script dangerouslySetInnerHTML={{ __html: LAUNCH_SCRIPT + THEME_INIT_SCRIPT + PERFORMANCE_INIT_SCRIPT }} />
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}

        <ThemeApplier />
        <SessionGuard />
        <AppModeProvider mode="normal">
        <AuthProvider>
          <ErrorBoundary>
            <Shell>{children}</Shell>
          </ErrorBoundary>
          <OrdinaryRuntime />
          <ServiceWorkerRegister />
        </AuthProvider>
        </AppModeProvider>
      </body>
    </html>
  );
}
