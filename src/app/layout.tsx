import OrdinaryRuntime from "@/components/OrdinaryRuntime";
import type { Metadata, Viewport } from "next";
import { Inter, Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import Shell from "@/components/Shell";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import ErrorBoundary from "@/components/ErrorBoundary";
import AuthProvider from "@/components/AuthProvider";
import ThemeApplier from "@/components/ThemeApplier";
import SessionGuard from "@/components/SessionGuard";
import { PERFORMANCE_INIT_SCRIPT } from "@/lib/clientPerformance";

/**
 * Ставим data-theme ДО гидрации React — иначе у вернувшегося пользователя
 * со светлой темой на долю секунды мелькнёт тёмная (дефолт стора), пока
 * зустанд не восстановит значение из localStorage. Ключ и форма записи
 * должны совпадать с persist-конфигом useThemeStore.
 */
const THEME_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem('yeahdays-theme');var theme=raw?JSON.parse(raw).state.theme:'light';document.documentElement.setAttribute('data-theme',theme==='dark'?'dark':'light');}catch(e){}})();`;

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
  },
  twitter: {
    card: "summary",
    title: "YeahGrind — Make learning a practice",
    description: "A personal study plan, focused sessions and progress you can see.",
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
  },
  // На iOS автоопределение превращает числа в телефонные ссылки — в
  // приложении про XP и стрики это выглядит как баг.
  formatDetection: { telephone: false, date: false, address: false },
  other: {
    // современный аналог apple-mobile-web-app-capable; Android и десктоп
    // ориентируются именно на него
    "mobile-web-app-capable": "yes",
  },
  // Суффикс -yg1 в именах иконок: iOS и Safari кэшируют файл по адресу и
  // после смены картинки продолжали показывать старую даже у заново
  // добавленного ярлыка. Новое имя — единственный надёжный сброс.
  icons: {
    icon: [
      { url: "/favicon-yg1.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192-yg1.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512-yg1.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-icon-yg1.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f8fc",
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
    <html lang="en" className={`${inter.variable} ${manrope.variable} ${reader.variable}`} suppressHydrationWarning>
      <body>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + PERFORMANCE_INIT_SCRIPT }} />
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}

        <ThemeApplier />
        <SessionGuard />
        <AuthProvider>
          <ErrorBoundary>
            <Shell>{children}</Shell>
          </ErrorBoundary>
          <OrdinaryRuntime />
          <ServiceWorkerRegister />
        </AuthProvider>
      </body>
    </html>
  );
}
