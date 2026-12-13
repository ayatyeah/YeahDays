"use client";

import { useCopy } from "@/i18n/useCopy";

export default function Loading() {
  const t = useCopy();
  return <p role="status" className="p-6 text-sm opacity-70">{t("Загрузка…")}</p>;
}
