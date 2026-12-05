"use client";

import { useRouter } from "next/navigation";
import AsciiScreen from "@/components/yg/AsciiScreen";
import { ygFonts } from "@/components/yg/fonts";

/** 404: большое «404» из живых символов, как слово на начальном экране. */
export default function NotFound() {
  const router = useRouter();
  return (
    <div className={ygFonts}>
      <AsciiScreen kind="404" caption="Страница не найдена"
        primary={{ label: "К расписанию", icon: "calendar-dots", href: "/schedule" }}
        secondary={{ label: "Назад", onClick: () => router.back() }} />
    </div>
  );
}
