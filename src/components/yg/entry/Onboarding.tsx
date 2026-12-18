"use client";

/**
 * /onboarding — три окна дальше по курсу камеры: предметы → электив →
 * Moodle. Финал — прыжок в приложение. Шаг 2 открывается сразу по
 * ?step=1 (смена электива из меню профиля).
 */

import { useLocaleStore } from "@/i18n/locale";
import { useCopy } from "@/i18n/useCopy";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useYgStore } from "@/store/useYgStore";
import { BASE, CORE_COURSES, COURSES, ELECTIVE_KEYS, ELECTIVES, type ElectiveKey, type Slot } from "@/lib/yg/data";
import { dayBlocks, pairCount } from "@/lib/yg/schedule";
import { DAYS, clock, pairs } from "@/lib/yg/time";
import { BtnTex, Scramble, spotMove } from "../fx";
import { Icon } from "../Icon";
import { useElectiveSync } from "../electiveSync";
import { EntryView, useEntry, useEntryPage, type Station } from "./EntryStage";

const weekOf = (list: readonly Slot[]) => [0, 1, 2, 3, 4, 5].flatMap((d) => dayBlocks(d, list).map((b) => ({ d, ...b })));
const tint = (c: string) => `color-mix(in srgb, ${c} 14%, transparent)`;

export default function Onboarding() {
  const params = useSearchParams();
  const step = Number(params.get("step")) || 0;
  const initial: Station = step >= 2 ? "ob3" : step === 1 ? "ob2" : "ob1";
  const e = useEntryPage(initial);
  const { ready } = useElectiveSync();
  const station = e.station ?? initial;
  if (!ready) return null;
  if (station === "ob2") return <Electives key="ob2" />;
  if (station === "ob3") return <Moodle key="ob3" />;
  return <Subjects key="ob1" />;
}

function Top({ n, onBack }: { n: number; onBack?: () => void }) {
  const t = useCopy();
  const lang = useYgStore((s) => s.lang);
  const setLang = useYgStore((s) => s.setLang);
  return (
    <div className="yg-ec-top">
      <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {onBack && <button type="button" className="yg-eback" onClick={onBack} aria-label={t("Назад")}><Icon name="caret-left" /></button>}
        <span className="yg-esteps" role="img" aria-label={`${t("Шаг")} ${n} / 3`}>{[1, 2, 3].map((i) => <i key={i} className={i === n ? "on" : i < n ? "done" : ""} />)}</span>
      </span>
      <span className="yg-elangs">{(["RU", "EN", "KK"] as const).map((l) => <button key={l} className="yg-elang" onClick={() => { setLang(l); useLocaleStore.getState().setLocale(l.toLowerCase() as "ru" | "en" | "kk"); }} aria-pressed={lang === l}>{l}</button>)}</span>
    </div>
  );
}

function Subjects() {
  const t = useCopy();
  const { go } = useEntry();
  return (
    <EntryView wide>
      <Top n={1} />
      <h1><Scramble text={t("Это твои предметы?")} delay={300} /></h1>
      <div className="yg-elist">
        {CORE_COURSES.map((k, i) => {
          const C = COURSES[k];
          return (
            <div key={k} className="yg-erow" style={{ ["--d" as string]: (0.2 + i * 0.06).toFixed(2) + "s" }}>
              <span className="yg-echip" style={{ color: C.color, background: tint(C.color) }}>{C.code}</span>
              <span className="yg-erow-t"><b>{C.name}</b><small>{C.teachers}</small></span>
              <span className="yg-erow-n">{pairs(BASE.filter((x) => x[3] === k).length)}</span>
            </div>
          );
        })}
        <div className="yg-erow dash" style={{ ["--d" as string]: "0.46s" }}><span className="yg-echip">GEC</span><span className="yg-erow-t"><b>{t("Электив по выбору")}</b><small>{t("Выберешь на следующем шаге")}</small></span></div>
      </div>
      <div className="yg-eacts">
        <button className="yg-ep" onClick={() => go("ob2")}><BtnTex /><Scramble text={t("Да, всё верно")} delay={500} hover /><Icon name="arrow-right" /></button>
      </div>
    </EntryView>
  );
}

function Electives() {
  const t = useCopy();
  const { go, back } = useEntry();
  const saved = useYgStore((s) => s.elective);
  const setElective = useYgStore((s) => s.setElective);
  const [pick, setPick] = useState<ElectiveKey | null>(saved);
  const [open, setOpen] = useState(false);
  const list = pick ? [...BASE, ...ELECTIVES[pick]] : BASE;
  let total = 0;
  for (let d = 0; d < 6; d++) total += pairCount(dayBlocks(d, list));
  return (
    <EntryView wide>
      <Top n={2} onBack={back} />
      <h1><Scramble text={t("Выбери электив")} delay={200} /></h1>
      <div className="yg-eels">
        {ELECTIVE_KEYS.map((k) => {
          const C = COURSES[k], bl = weekOf(ELECTIVES[k]);
          return (
            <button key={k} className="yg-eel" onClick={() => setPick(k)} onMouseMove={spotMove} aria-pressed={pick === k}>
              <span className="yg-eel-top"><span className="yg-echip" style={{ color: C.color, background: tint(C.color) }}>{C.code}</span><span className="yg-etick"><Icon name="check" /></span></span>
              <b>{C.name}</b>
              <small>+{pairs(pairCount(bl))}<br />{bl.map((b) => `${DAYS[b.d]} ${clock(b.s)}–${clock(b.e)}`).join(" · ")}</small>
            </button>
          );
        })}
      </div>
      <div className="yg-eweek">
        <button className="yg-eweek-h" onClick={() => setOpen(!open)} aria-expanded={open}><b>{t("Твоя неделя")}</b><span>{pairs(total)}</span><Icon name="caret-down" /></button>
        {open && <div className="yg-eweek-l">{[0, 1, 2, 3, 4, 5].map((d) => {
          const all = dayBlocks(d, list), n = pairCount(all), add = pick ? pairCount(dayBlocks(d, ELECTIVES[pick])) : 0;
          return <div key={d} className={"yg-eweek-d" + (n ? "" : " off")}><b>{DAYS[d]}</b><span>{n ? pairs(n) : t("нет пар")}</span><em>{add ? "+" + add : ""}</em><small>{n ? clock(all[0].s) + "–" + clock(all[all.length - 1].e) : ""}</small></div>;
        })}</div>}
      </div>
      <div className="yg-eacts">
        <button className="yg-ep" disabled={!pick} onClick={() => { if (pick) { setElective(pick); go("ob3"); } }}><BtnTex /><span>{t("Дальше")}</span><Icon name="arrow-right" /></button>
      </div>
    </EntryView>
  );
}

function Moodle() {
  const t = useCopy();
  const { back, warp, callbackUrl } = useEntry();
  const router = useRouter();
  const elective = useYgStore((s) => s.elective);
  const finish = (moodle: boolean) => {
    if (!elective) { back(); return; }
    warp(() => router.replace(moodle ? "/settings?s=crs&lms=1" : callbackUrl));
  };
  return (
    <EntryView wide>
      <Top n={3} onBack={back} />
      <h1><Scramble text={t("Подключить Moodle?")} delay={200} /></h1>
      <p className="yg-esub">{t("Задания и квизы сами появятся в «Дедлайнах».")}</p>
      <div className="yg-eacts" style={{ marginTop: 24 }}>
        <button className="yg-ep" onClick={() => finish(true)}><BtnTex /><Scramble text={t("Подключить Moodle")} delay={400} hover /></button>
        <button className="yg-eg" onClick={() => finish(false)} onMouseMove={spotMove}><span>{t("Пропустить")}</span></button>
      </div>
    </EntryView>
  );
}
