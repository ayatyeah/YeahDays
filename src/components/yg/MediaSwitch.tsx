"use client";
/** «Медиа» = музыка + лента: одна вкладка внизу, переключатель вверху — как «Расписание / Дедлайны» в «Плане». */
import { useCopy } from "@/i18n/useCopy";
import { useYg } from "./state";

export default function MediaSwitch({ at }: { at: "/music" | "/feed" }) {
  const ygT = useCopy();
  const { isMob, go } = useYg();
  if (!isMob) return null;
  return (
    <div data-no-i18n className="ym-plan ym-media" role="tablist" aria-label={ygT("Медиа")}>
      <span className="ym-plan-ind" aria-hidden="true" style={{ transform: at === "/feed" ? "translateX(100%)" : undefined }} />
      <button role="tab" aria-selected={at === "/music"} onClick={() => { if (at !== "/music") go("/music"); }}>{ygT("Музыка")}</button>
      <button role="tab" aria-selected={at === "/feed"} onClick={() => { if (at !== "/feed") go("/feed"); }}>{ygT("Лента")}</button>
    </div>
  );
}
