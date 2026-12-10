"use client";
import { useCopy } from "@/i18n/useCopy";

import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react";
import { useDeadlines } from "./state";

export interface PlanSwitchApi {
  /** p: 0 — «Расписание», 1 — «Дедлайны», между ними — пока тянут пальцем. */
  set: (p: number, animate: boolean) => void;
}

/**
 * Пилюля «Расписание | Дедлайны» над лентой «Плана». Управляется снаружи:
 * подложка едет вместе с лентой, в том числе за пальцем.
 */
export default function PlanSwitch({ idx, onPick, api }: { idx: 0 | 1; onPick: (i: 0 | 1) => void; api: Ref<PlanSwitchApi> }) {
  const ygT = useCopy();
  const { list } = useDeadlines();
  const soon = list.filter((x) => !x.done && x.rel < 2 * 1440).length;
  const urgent = list.some((x) => !x.done && x.rel >= 0 && x.rel < 1440);
  const ref = useRef<HTMLDivElement>(null);

  const set = (p: number, animate: boolean) => {
    const el = ref.current; if (!el) return;
    const [a, b] = Array.from(el.querySelectorAll("button")) as HTMLElement[];
    const ind = el.querySelector<HTMLElement>(".ym-plan-ind"); if (!a || !b || !ind) return;
    const q = Math.max(0, Math.min(1, p));
    ind.style.transition = animate ? "" : "none";
    ind.style.width = a.offsetWidth + (b.offsetWidth - a.offsetWidth) * q + "px";
    ind.style.transform = `translateX(${a.offsetLeft - 3 + (b.offsetLeft - a.offsetLeft) * q}px)`;
  };
  useImperativeHandle(api, () => ({ set }));
  useLayoutEffect(() => { set(idx, false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="ym-plan" ref={ref} role="tablist" aria-label={ygT("План")}>
      <span className="ym-plan-ind" aria-hidden="true" />
      <button role="tab" aria-selected={idx === 0} onClick={() => onPick(0)}>{ygT("Расписание")}</button>
      <button role="tab" aria-selected={idx === 1} onClick={() => onPick(1)}>
        {ygT("Дедлайны")}{soon > 0 && <b className={urgent ? "urg" : undefined}>{soon}</b>}
      </button>
    </div>
  );
}
