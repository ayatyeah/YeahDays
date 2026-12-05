"use client";

import { useEffect } from "react";
import AsciiScreen from "@/components/yg/AsciiScreen";
import { ygFonts } from "@/components/yg/fonts";

/** Ошибка страницы: красное «ERROR» с глитчем; «Перезапустить» заново рендерит сегмент. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className={ygFonts}>
      <AsciiScreen kind="error" caption="Что-то пошло не так"
        primary={{ label: "Перезапустить", icon: "arrow-counter-clockwise", onClick: reset }}
        secondary={{ label: "К расписанию", href: "/schedule" }} />
    </div>
  );
}
