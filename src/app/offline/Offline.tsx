"use client";

import AsciiScreen from "@/components/yg/AsciiScreen";

export default function Offline() {
  const retry = async () => {
    // Пробуем дотянуться до сервера; получилось — перезагружаем текущий адрес.
    try {
      const r = await fetch("/api/visit", { method: "HEAD", cache: "no-store" });
      if (r.status < 500) { window.location.reload(); return; }
    } catch { /* всё ещё офлайн */ }
    await new Promise((res) => setTimeout(res, 900));
  };
  return (
    <AsciiScreen kind="offline" caption="Нет сети"
      primary={{ label: "Повторить", icon: "arrows-clockwise", onClick: retry }}
      secondary={{ label: "К расписанию", href: "/schedule" }} />
  );
}
