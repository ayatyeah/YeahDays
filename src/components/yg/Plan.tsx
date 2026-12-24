"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import Deadlines from "./Deadlines";
import PlanSwitch, { type PlanSwitchApi } from "./PlanSwitch";
import Schedule, { MobileSchedule } from "./Schedule";
import { useYg } from "./state";

const PATHS = ["/schedule", "/deadlines"] as const;
const EASE = "transform .4s cubic-bezier(.32,.72,.24,1)";

/**
 * «План» на телефоне: расписание и дедлайны лежат рядом в одной ленте.
 * Переключение — сдвиг ленты без запроса к серверу; свайп тянет её за
 * пальцем; адрес меняется через history (ссылки и «назад» работают).
 * На компьютере — как раньше, две отдельные страницы.
 */
export default function Plan({ initial }: { initial: 0 | 1 }) {
  const { isMob } = useYg();
  if (!isMob) return initial ? <Deadlines /> : <Schedule />;
  return <MobilePlan initial={initial} />;
}

function MobilePlan({ initial }: { initial: 0 | 1 }) {
  const { zones, go } = useYg();
  const [idx, setIdx] = useState<0 | 1>(initial);
  const idxRef = useRef(idx); idxRef.current = idx;
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const pill = useRef<PlanSwitchApi>(null);

  const width = () => box.current?.offsetWidth || window.innerWidth;
  const place = useCallback((x: number, animate: boolean) => {
    const t = track.current; if (!t) return;
    t.style.transition = animate ? EASE : "none";
    t.style.transform = `translate3d(${x}px,0,0)`;
    pill.current?.set(-x / width(), animate);
  }, []);

  const show = useCallback((i: 0 | 1, animate = true) => {
    if (i !== idxRef.current) {
      haptic();
      document.querySelector(".ym-sc")?.scrollTo({ top: 0 });
      // Адрес меняем без перехода: Next подхватывает history, страница не грузится заново.
      window.history.replaceState(window.history.state, "", PATHS[i]);
    }
    setIdx(i);
    place(-i * width(), animate);
  }, [place]);

  useLayoutEffect(() => { place(-initial * width(), false); }, [initial, place]);
  useEffect(() => {
    const r = () => place(-idxRef.current * width(), false);
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, [place]);

  // Свайп: на краю зоны (суббота, «Назначено») и вне зон — лента едет за пальцем.
  zones.current.plan = {
    prev: null, next: null,
    pager: {
      move: (dx) => {
        const w = width(), base = -idxRef.current * w;
        let x = base + dx;
        if (x > 0) x = x * 0.25; else if (x < -w) x = -w + (x + w) * 0.25; // сопротивление на краях
        place(x, false);
      },
      end: (dx) => {
        const w = width(), cur = idxRef.current;
        // С «Дедлайнов» дальше влево — следующий раздел, как свайп между вкладками.
        if (cur === 1 && dx < -w * 0.3) { place(-w, true); go("/music"); return; }
        const to = Math.abs(dx) > w * 0.22 ? (Math.max(0, Math.min(1, cur + (dx < 0 ? 1 : -1))) as 0 | 1) : cur;
        show(to);
      },
    },
  };

  return (
    <div className="ym-planwrap" data-swipe="plan">
      <PlanSwitch idx={idx} onPick={(i) => show(i)} api={pill} />
      <div className="ym-pager" ref={box}>
        <div className="ym-track" ref={track}>
          <section className={"ym-pane" + (idx === 0 ? " on" : "")} aria-hidden={idx !== 0} inert={idx !== 0 ? true : undefined}><MobileSchedule /></section>
          <section className={"ym-pane" + (idx === 1 ? " on" : "")} aria-hidden={idx !== 1} inert={idx !== 1 ? true : undefined}><Deadlines /></section>
        </div>
      </div>
    </div>
  );
}
