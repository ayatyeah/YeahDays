"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signOut } from "@/lib/signOut";
import { useThemeStore } from "@/store/useThemeStore";
import { useSyncStatus } from "@/store/useSyncStatus";
import { useYgStore, type YgPrefs } from "@/store/useYgStore";
import { ACCENTS, COURSES } from "@/lib/yg/data";
import { Icon } from "./Icon";
import { useProfile } from "./YgFrame";
import { useBack, useYg } from "./state";

type Sec = "cal" | "rem" | "crs" | "sys" | "acc";
const SECS: { k: Sec; label: string; ic: string; gc: string }[] = [
  { k: "cal", label: "Календарь", ic: "calendar-dots", gc: "#7088FF" },
  { k: "rem", label: "Напоминания", ic: "bell", gc: "#FFB86B" },
  { k: "crs", label: "Курсы", ic: "books", gc: "#5EE6D0" },
  { k: "sys", label: "Системные", ic: "gear-six", gc: "#A1A1B5" },
  { k: "acc", label: "Аккаунт", ic: "user-circle", gc: "#B8F25A" },
];
const isSec = (v: string | null): v is Sec => !!v && SECS.some((s) => s.k === v);

interface LmsState { connected: boolean; microsoftLinked: boolean; lastSyncedAt: string | null; lastError: string | null }

/** Подключение календаря LMS: тот же API, что и раньше (/api/account/lms). */
function useLms() {
  const [st, setSt] = useState<LmsState | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/account/lms", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setSt(await r.json()); setFailed(false);
    } catch { setFailed(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const call = async (method: string, body?: unknown) => {
    const r = await fetch("/api/account/lms", { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error || "Не получилось, попробуй позже");
    await load();
    return data;
  };
  return { st, failed, call };
}

type Row = { label: string; sub?: string; body: React.ReactNode; wrap?: boolean };

function Toggle({ on, label, flip }: { on: boolean; label: string; flip: () => void }) {
  return <button className="yg-sw" role="switch" aria-checked={on} aria-label={label} onClick={flip}><i /></button>;
}
function Seg<T extends string>({ opts, cur, pick }: { opts: [T, string][]; cur: T; pick: (v: T) => void }) {
  return <div className="yg-set-seg">{opts.map(([v, l]) => <button key={v} onClick={() => pick(v)} aria-pressed={cur === v}>{l}</button>)}</div>;
}

function useRows(sec: Sec): Row[] {
  const s = useYgStore();
  const theme = useThemeStore(state => state.theme);
  const setTheme = useThemeStore(state => state.setTheme);
  const { go, toast } = useYg();
  const lms = useLms();
  const params = useSearchParams();
  const [form, setForm] = useState(params.get("lms") === "1");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const p = s.prefs;
  const tg = <K extends keyof YgPrefs>(k: K, label: string, sub?: string): Row => ({ label, sub, body: <Toggle on={!!p[k]} label={label} flip={() => s.setPref(k, !p[k] as YgPrefs[K])} /> });
  const run = async (fn: () => Promise<unknown>, ok: string | ((d: { created?: number }) => string)) => {
    setBusy(true);
    try { const d = (await fn()) as { created?: number }; toast(typeof ok === "string" ? ok : ok(d)); }
    catch (e) { toast((e as Error).message); }
    finally { setBusy(false); }
  };
  const el = s.elective;

  if (sec === "cal") return [
    { label: "Вид по умолчанию", body: <Seg opts={[["day", "День"], ["week", "Неделя"]]} cur={s.defMode} pick={s.setDefMode} /> },
    { label: "Элективы", sub: el ? `${COURSES[el].code} · ${COURSES[el].name}` : "Не выбраны", body: <button className="yg-set-btn" onClick={() => go("/onboarding?step=1")}>Изменить</button> },
    tg("gaps", "Окна между парами"),
    tg("hol", "Праздники и каникулы"),
    tg("dimLms", "Приглушать пары в LMS"),
  ];
  if (sec === "rem") return [
    tg("push", "Уведомления в браузере"),
    { label: "Перед парой", wrap: true, body: <Seg opts={[["off", "Выкл"], ["5", "5 мин"], ["10", "10 мин"], ["15", "15 мин"]]} cur={p.before} pick={(v) => s.setPref("before", v)} /> },
    tg("teams", "Всегда напоминать о Teams"),
    { label: "Перед дедлайном", wrap: true, body: <div className="yg-chips">{([["d3", "За 3 дня"], ["d1", "За сутки"], ["h3", "За 3 часа"], ["h1", "За час"]] as [keyof YgPrefs["dl"], string][]).map(([v, l]) => (
      <button key={v} className="yg-chip" onClick={() => s.setPref("dl", { ...p.dl, [v]: !p.dl[v] })} aria-pressed={p.dl[v]}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{l}</button>
    ))}</div> },
    tg("quiet", "Тихие часы", "23:00–08:00"),
  ];
  if (sec === "crs") {
    const c = lms.st?.connected;
    const rows: Row[] = [{
      label: "LMS AITU (Moodle)",
      sub: c && lms.st?.lastSyncedAt ? "Обновлено " + new Date(lms.st.lastSyncedAt).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : undefined,
      body: lms.st === null ? <span className="yg-set-note">{lms.failed ? "нет связи" : "…"}</span> : c ? <>
        <span className="yg-set-note ok">подключено</span>
        <button className="yg-set-btn" disabled={busy} onClick={() => run(async () => { const d = await lms.call("POST"); await useSyncStatus.getState().syncNow?.(); return d; }, (d) => d.created ? `Новых дедлайнов: ${d.created}` : "Новых дедлайнов нет")}>Обновить</button>
        <button className="yg-set-btn danger" disabled={busy} onClick={() => run(() => lms.call("DELETE"), "Календарь отключён")}>Отключить</button>
      </> : <>
        <span className="yg-set-note">не подключено</span>
        <button className="yg-set-btn primary" onClick={() => setForm(!form)}>Подключить</button>
      </>,
    }];
    if (form && !c) rows.push({ label: "Ссылка календаря", sub: "LMS → Календарь → Экспорт → Get calendar URL", wrap: true, body: (
      <form className="yg-lmsf" onSubmit={(e) => { e.preventDefault(); void run(async () => { const d = await lms.call("PUT", { url: url.trim(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Almaty" }); await lms.call("POST").catch(() => null); await useSyncStatus.getState().syncNow?.(); setForm(false); setUrl(""); return d; }, "Календарь LMS подключён"); }}>
        <input className="yg-input" type="url" required placeholder="https://lms.astanait.edu.kz/calendar/export_execute.php?…" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button className="yg-set-btn primary" disabled={busy || !url.trim()}>Сохранить</button>
      </form>
    ) });
    return rows.concat([
      { label: "Порядок курсов", body: <Seg opts={[["sched", "По расписанию"], ["abc", "По алфавиту"]]} cur={p.order} pick={(v) => s.setPref("order", v)} /> },
      tg("shuffle", "Перемешивать вопросы"),
      tg("instant", "Сразу показывать ответ"),
    ]);
  }
  if (sec === "sys") return [
    { label: "Тема приложения", body: <Seg opts={[["dark", "Тёмная"], ["light", "Светлая"]]} cur={theme} pick={setTheme} /> },
    { label: "Язык", body: <Seg opts={[["RU", "RU"], ["EN", "EN"], ["KK", "KK"]]} cur={s.lang} pick={s.setLang} /> },
    { label: "Акцентный цвет", body: <>{ACCENTS.map(([c, l]) => <button key={c} className="yg-swatch" onClick={() => s.setAccent(c)} aria-pressed={s.accent.toUpperCase() === c} aria-label={l} title={l} style={{ ["--sw" as string]: c }} />)}</> },
    { label: "Анимации", body: <Seg opts={[["full", "Все"], ["less", "Меньше"]]} cur={p.motion} pick={(v) => s.setPref("motion", v)} /> },
  ];
  return [
    { label: "Microsoft AITU", body: lms.st === null ? <span className="yg-set-note">{lms.failed ? "нет связи" : "…"}</span> : lms.st.microsoftLinked ? <span className="yg-set-note ok">подключён</span> : <span className="yg-set-note">не привязан</span> },
    { label: "Учебный профиль", body: <button className="yg-set-btn" onClick={() => go("/account/study")}>Открыть</button> },
    { label: "Данные и устройства", body: <button className="yg-set-btn" onClick={() => go("/account")}>Открыть</button> },
    { label: "Пройти настройку заново", body: <button className="yg-set-btn" onClick={() => go("/onboarding")}>Открыть</button> },
    { label: "Выйти из аккаунта", body: <button className="yg-set-btn danger" onClick={() => void signOut({ callbackUrl: "/login" })}>Выйти</button> },
  ];
}

function Profile({ big }: { big?: boolean }) {
  const me = useProfile();
  return big
    ? <div className="ym-prof"><span className="ym-prof-av">{me.letter}</span><div><b>{me.name}</b><small>Студент · Astana IT University</small></div></div>
    : <div className="yg-set-prof"><span>{me.letter}</span><div><b>{me.name}</b><small>Студент · Astana IT University</small></div></div>;
}

export default function Settings() {
  const { isMob } = useYg();
  const params = useSearchParams();
  const q = params.get("s");
  const [tab, setTab] = useState<Sec>(isSec(q) ? q : "cal");
  if (isMob) return isSec(q) ? <MobileSection sec={q} /> : <MobileProfile />;
  const cur = SECS.find((x) => x.k === tab)!;
  return <>
    <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>Настройки</h1>
    <div className="yg-set">
      <nav className="yg-set-nav" aria-label="Разделы настроек">
        {SECS.map((t) => <button key={t.k} className="yg-set-tab" onClick={() => { setTab(t.k); window.history.replaceState(null, "", "/settings?s=" + t.k); }} aria-pressed={tab === t.k}><Icon name={t.ic} fill={tab === t.k} /><span>{t.label}</span></button>)}
      </nav>
      <section className="yg-set-body">
        <h2>{cur.label}</h2>
        {tab === "acc" && <Profile />}
        <Rows sec={tab} />
      </section>
    </div>
  </>;
}

function Rows({ sec, mobile }: { sec: Sec; mobile?: boolean }) {
  const rows = useRows(sec);
  return (
    <div className={mobile ? "ym-fade ym-setcard" : "yg-set-card"}>
      {rows.map((r) => (
        <div key={r.label} className={mobile ? "ym-srow" + (r.wrap ? " wrap" : "") : "yg-set-row" + (r.wrap ? " yg-set-wrap" : "")}>
          <div className="yg-set-l"><b>{r.label}</b>{r.sub && <small>{r.sub}</small>}</div>
          <div className={mobile ? "ym-srow-r" : "yg-set-r"}>{r.body}</div>
        </div>
      ))}
    </div>
  );
}

function MobileSection({ sec }: { sec: Sec }) {
  const { go } = useYg();
  useBack(() => go("/profile", "pop"));
  const cur = SECS.find((x) => x.k === sec)!;
  return <>
    <button className="ym-back" onClick={() => go("/profile", "pop")}><Icon name="caret-left" />Профиль</button>
    <header className="ym-hd"><div><h1>{cur.label}</h1></div></header>
    <Rows sec={sec} mobile />
  </>;
}

export function MobileProfile() {
  const { go, loading, isMob } = useYg();
  const s = useYgStore();
  if (!isMob) return <Settings />;
  const el = COURSES[s.elective ?? "te"];
  const SWN: Record<string, string> = { "#7088FF": "ультрамарин", "#B8F25A": "лайм", "#5EE6D0": "мята", "#FFB86B": "абрикос" };
  const val: Record<Sec, string> = {
    cal: s.prefs.gaps ? "окна видны" : "без окон",
    rem: s.prefs.before === "off" ? "выкл" : `за ${s.prefs.before} мин`,
    crs: s.prefs.order === "abc" ? "по алфавиту" : "по расписанию",
    sys: `${s.lang} · ${SWN[s.accent.toUpperCase()] || "свой"}`,
    acc: "AITU",
  };
  return <>
    <header className="ym-hd"><div><h1>Профиль</h1></div></header>
    {loading ? (
      <div className="ym-sk-wrap"><div className="ym-sk-prof"><i className="ym-sk" style={{ width: 60, height: 60, borderRadius: 18 }} /><div style={{ flex: 1 }}><i className="ym-sk" style={{ width: "50%" }} /><i className="ym-sk" style={{ width: "70%" }} /></div></div><i className="ym-sk" style={{ height: 120, borderRadius: 18 }} /><i className="ym-sk" style={{ height: 230, borderRadius: 18 }} /></div>
    ) : (
      <div className="ym-fade">
        <Profile big />
        <div className="ym-group"><button className="ym-gi" onClick={() => go("/workspace", "push")}><Icon name="squares-four" /><span className="ym-gi-l">Рабочее пространство</span><Icon name="caret-right" /></button></div>
        <h3 className="ym-cap">Элективы</h3>
        <div className="ym-el" style={{ ["--c" as string]: el.color }}><span className="ym-code">{el.code}</span><div className="ym-tx"><b>{el.name}</b><small>{el.teachers}</small></div><button className="yg-set-btn" onClick={() => go("/onboarding?step=1")}>Изменить</button></div>
        <h3 className="ym-cap">Настройки</h3>
        <div className="ym-group">{SECS.map((t) => (
          <button key={t.k} className="ym-gi" onClick={() => go("/settings?s=" + t.k, "push")}>
            <span className="ym-gi-ic" style={{ ["--gc" as string]: t.gc }}><Icon name={t.ic} fill /></span><span className="ym-gi-l">{t.label}</span><span className="ym-gi-v">{val[t.k]}</span><Icon className="ym-go" name="caret-right" />
          </button>
        ))}</div>
        <div className="ym-group"><button className="ym-gi danger" onClick={() => void signOut({ callbackUrl: "/login" })}><span className="ym-gi-ic" style={{ ["--gc" as string]: "#FF5A5F" }}><Icon name="sign-out" /></span><span className="ym-gi-l">Выйти из аккаунта</span></button></div>
      </div>
    )}
  </>;
}
