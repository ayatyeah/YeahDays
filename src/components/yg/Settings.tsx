"use client";
import { useCopy } from "@/i18n/useCopy";

import ReminderSettings from "./ReminderSettings";
import WallpaperButtons from "./WallpaperButtons";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signOut } from "@/lib/signOut";
import { useThemeStore } from "@/store/useThemeStore";
import { useLocaleStore, type Locale } from "@/i18n/locale";
import { haptic } from "@/lib/haptics";
import { useSyncStatus } from "@/store/useSyncStatus";
import { useYgStore, type YgPrefs } from "@/store/useYgStore";
import { ACCENTS, COURSES } from "@/lib/yg/data";
import { Icon, YgMark } from "./Icon";
import { useProfile } from "./YgFrame";
import { useAccountElective } from "./electiveSync";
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
function useLms(enabled = true) {
  const ygT = useCopy();
  const [st, setSt] = useState<LmsState | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/account/lms", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setSt(await r.json()); setFailed(false);
    } catch { setFailed(true); }
  }, []);
  useEffect(() => { if (enabled) void load(); }, [load, enabled]);
  const call = async (method: string, body?: unknown) => {
    const r = await fetch("/api/account/lms", { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error || ygT("Не получилось, попробуй позже"));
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
  const ygT = useCopy();
  const s = useYgStore();
  const theme = useThemeStore(state => state.theme);
  const setTheme = useThemeStore(state => state.setTheme);
  const { go, toast } = useYg();
  const lms = useLms(sec === "crs" || sec === "acc");
  const params = useSearchParams();
  const [form, setForm] = useState(params.get("lms") === "1");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const p = s.prefs;
  const locale = useLocaleStore(st => st.locale);
  const setLocale = useLocaleStore(st => st.setLocale);
  const [draft, setDraft] = useState<{ theme: typeof theme; lang: Locale; accent: string; motion: YgPrefs["motion"] } | null>(null);
  const d = draft ?? { theme, lang: locale, accent: s.accent.toUpperCase(), motion: p.motion };
  const put = (patch: Partial<typeof d>) => setDraft({ ...d, ...patch });
  const dirty = !!draft && (d.theme !== theme || d.lang !== locale || d.accent !== s.accent.toUpperCase() || d.motion !== p.motion);
  const tg = <K extends keyof YgPrefs>(k: K, label: string, sub?: string): Row => ({ label, sub, body: <Toggle on={!!p[k]} label={label} flip={() => s.setPref(k, !p[k] as YgPrefs[K])} /> });
  const run = async (fn: () => Promise<unknown>, ok: string | ((d: { created?: number }) => string)) => {
    setBusy(true);
    try { const d = (await fn()) as { created?: number }; toast(typeof ok === "string" ? ok : ok(d)); }
    catch (e) { toast((e as Error).message); }
    finally { setBusy(false); }
  };
  const el = useAccountElective();

  if (sec === "cal") return [
    { label: ygT("Вид по умолчанию"), body: <Seg opts={[["day", ygT("День")], ["week", ygT("Неделя")]]} cur={s.defMode} pick={s.setDefMode} /> },
    { label: ygT("Элективы"), sub: el ? `${COURSES[el].code} · ${COURSES[el].name}` : ygT("Не выбраны"), body: <button className="yg-set-btn" onClick={() => go("/onboarding?step=1")}>{ygT("Изменить")}</button> },
    { label: ygT("Обои с расписанием"), sub: ygT("Картинка недели для экрана блокировки"), body: <WallpaperButtons /> },
    tg("gaps", ygT("Окна между парами")),
    tg("hol", ygT("Праздники и каникулы")),
    tg("dimLms", ygT("Приглушать пары в LMS")),
  ];
  if (sec === "crs") {
    const c = lms.st?.connected;
    const rows: Row[] = [{
      label: "LMS AITU (Moodle)",
      sub: c && lms.st?.lastSyncedAt ? ygT("Обновлено ") + new Date(lms.st.lastSyncedAt).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : undefined,
      body: lms.st === null ? <span className="yg-set-note">{lms.failed ? ygT("нет связи") : "…"}</span> : c ? <>
        <span className="yg-set-note ok">{ygT("подключено")}</span>
        <button className="yg-set-btn" disabled={busy} onClick={() => run(async () => { const d = await lms.call("POST"); await useSyncStatus.getState().syncNow?.(); return d; }, (d) => d.created ? `Новых дедлайнов: ${d.created}` : ygT("Новых дедлайнов нет"))}>{ygT("Обновить")}</button>
        <button className="yg-set-btn danger" disabled={busy} onClick={() => run(() => lms.call("DELETE"), ygT("Календарь отключён"))}>{ygT("Отключить")}</button>
      </> : <>
        <span className="yg-set-note">{ygT("не подключено")}</span>
        <button className="yg-set-btn primary" onClick={() => setForm(!form)}>{ygT("Подключить")}</button>
      </>,
    }];
    if (form && !c) rows.push({ label: ygT("Ссылка календаря"), sub: ygT("LMS → Календарь → Экспорт → Get calendar URL"), wrap: true, body: (
      <form className="yg-lmsf" onSubmit={(e) => { e.preventDefault(); void run(async () => { const d = await lms.call("PUT", { url: url.trim(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Almaty" }); await lms.call("POST").catch(() => null); await useSyncStatus.getState().syncNow?.(); setForm(false); setUrl(""); return d; }, ygT("Календарь LMS подключён")); }}>
        <input className="yg-input" type="url" required placeholder="https://lms.astanait.edu.kz/calendar/export_execute.php?…" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button className="yg-set-btn primary" disabled={busy || !url.trim()}>{ygT("Сохранить")}</button>
      </form>
    ) });
    return rows.concat([
      { label: ygT("Порядок курсов"), body: <Seg opts={[["sched", ygT("По расписанию")], ["abc", ygT("По алфавиту")]]} cur={p.order} pick={(v) => s.setPref("order", v)} /> },
      tg("shuffle", ygT("Перемешивать варианты ответа")),
      tg("instant", ygT("Сразу показывать ответ")),
    ]);
  }
  if (sec === "sys") return [
    { label: ygT("Тема приложения"), body: <Seg opts={[["dark", ygT("Тёмная")], ["light", ygT("Светлая")]]} cur={d.theme} pick={(v) => put({ theme: v })} /> },
    { label: ygT("Язык"), body: <Seg opts={[["ru", "RU"], ["en", "EN"], ["kk", "KK"]]} cur={d.lang} pick={(v) => put({ lang: v })} /> },
    { label: ygT("Акцентный цвет"), body: <>{ACCENTS.map(([c, l]) => <button key={c} className="yg-swatch" onClick={() => put({ accent: c })} aria-pressed={d.accent === c} aria-label={l} title={l} style={{ ["--sw" as string]: c }} />)}</> },
    { label: ygT("Анимации"), body: <Seg opts={[["full", ygT("Все")], ["less", ygT("Меньше")]]} cur={d.motion} pick={(v) => put({ motion: v })} /> },
    { label: "", wrap: true, body: <button className="yg-set-save" disabled={!dirty} onClick={() => {
      setTheme(d.theme); setLocale(d.lang); s.setLang(d.lang.toUpperCase() as "RU" | "EN" | "KK"); s.setAccent(d.accent); s.setPref("motion", d.motion);
      setDraft(null); haptic("success"); toast(ygT("Настройки применены"));
    }}>{ygT("Сохранить настройки")}</button> },
  ];
  return [
    { label: "Microsoft AITU", body: lms.st === null ? <span className="yg-set-note">{lms.failed ? ygT("нет связи") : "…"}</span> : lms.st.microsoftLinked ? <span className="yg-set-note ok">{ygT("подключён")}</span> : <span className="yg-set-note">{ygT("не привязан")}</span> },
    { label: ygT("Учебный профиль"), body: <button className="yg-set-btn" onClick={() => go("/account/study")}>{ygT("Открыть")}</button> },
    { label: ygT("Данные и устройства"), body: <button className="yg-set-btn" onClick={() => go("/account")}>{ygT("Открыть")}</button> },
    { label: ygT("Пройти настройку заново"), body: <button className="yg-set-btn" onClick={() => go("/onboarding")}>{ygT("Открыть")}</button> },
    { label: ygT("Выйти из аккаунта"), body: <button className="yg-set-btn danger" onClick={() => void signOut({ callbackUrl: "/login" })}>{ygT("Выйти")}</button> },
  ];
}

function Profile({ big }: { big?: boolean }) {
  const ygT = useCopy();
  const me = useProfile();
  return big
    ? <div className="ym-prof">
        <span className="ym-prof-av" aria-hidden="true">{me.letter}</span>
        <div className="ym-prof-identity"><b>{me.name}</b><small>{ygT("Студент · Astana IT University")}</small></div>
        <span className="ym-prof-mark" aria-hidden="true"><YgMark size={34} /></span>
      </div>
    : <div className="yg-set-prof"><span>{me.letter}</span><div><b>{me.name}</b><small>{ygT("Студент · Astana IT University")}</small></div></div>;
}

export default function Settings() {
  const ygT = useCopy();
  const { isMob } = useYg();
  const params = useSearchParams();
  const q = params.get("s");
  const [tab, setTab] = useState<Sec>(isSec(q) ? q : "cal");
  if (isMob) return isSec(q) ? <MobileSection sec={q} /> : <MobileProfile />;
  const cur = SECS.find((x) => x.k === tab)!;
  return <div className="yg-settings">
    <h1 className="yg-settings-title">{ygT("Настройки")}</h1>
    <div className="yg-set">
      <nav className="yg-set-nav" aria-label={ygT("Разделы настроек")}>
        {SECS.map((t) => <button key={t.k} className="yg-set-tab" onClick={() => { setTab(t.k); window.history.replaceState(null, "", "/settings?s=" + t.k); }} aria-pressed={tab === t.k}><span className="yg-settings-icon" style={{ "--section-color": t.gc } as React.CSSProperties}><Icon name={t.ic} fill={tab === t.k} /></span><span>{ygT(t.label)}</span></button>)}
      </nav>
      <section className="yg-set-body" aria-labelledby="settings-section">
        <header className="yg-settings-head" style={{ "--section-color": cur.gc } as React.CSSProperties}>
          <span className="yg-settings-icon"><Icon name={cur.ic} fill /></span>
          <h2 id="settings-section">{ygT(cur.label)}</h2>
        </header>
        {tab === "acc" && <Profile />}
        <Rows sec={tab} />
      </section>
    </div>
  </div>;
}

function Rows({ sec, mobile }: { sec: Sec; mobile?: boolean }) {
  if (sec === "rem") return <ReminderSettings mobile={mobile} />;
  return <OtherRows sec={sec} mobile={mobile} />;
}
function OtherRows({ sec, mobile }: { sec: Sec; mobile?: boolean }) {
  const ygT = useCopy();
  const rows = useRows(sec);
  return (
    <div className={mobile ? "ym-fade ym-setcard" : "yg-set-card"}>
      {rows.map((r) => (
        <div key={ygT(r.label)} className={mobile ? "ym-srow" + (r.wrap ? " wrap" : "") : "yg-set-row" + (r.wrap ? " yg-set-wrap" : "")}>
          <div className="yg-set-l"><b>{ygT(r.label)}</b>{r.sub && <small>{ygT(r.sub)}</small>}</div>
          <div className={mobile ? "ym-srow-r" : "yg-set-r"}>{r.body}</div>
        </div>
      ))}
    </div>
  );
}

function MobileSection({ sec }: { sec: Sec }) {
  const ygT = useCopy();
  const { go } = useYg();
  useBack(() => go("/profile", "pop"));
  const cur = SECS.find((x) => x.k === sec)!;
  return <div className="yg-settings yg-settings-mobile">
    <button className="ym-back" onClick={() => go("/profile", "pop")}><Icon name="caret-left" />{ygT("Профиль")}</button>
    <header className="yg-settings-head" style={{ "--section-color": cur.gc } as React.CSSProperties}>
      <span className="yg-settings-icon"><Icon name={cur.ic} fill /></span>
      <h1>{ygT(cur.label)}</h1>
    </header>
    <Rows sec={sec} mobile />
  </div>;
}

export function MobileProfile() {
  const ygT = useCopy();
  const { go, loading, isMob } = useYg();
  const s = useYgStore();
  const elective = useAccountElective();
  if (!isMob) return <Settings />;
  const el = elective ? COURSES[elective] : null;
  const SWN: Record<string, string> = { "#7088FF": ygT("ультрамарин"), "#B8F25A": ygT("лайм"), "#5EE6D0": ygT("мята"), "#FFB86B": ygT("абрикос") };
  const val: Record<Sec, string> = {
    cal: s.prefs.gaps ? ygT("окна видны") : ygT("без окон"),
    rem: !s.prefs.push || s.prefs.before === "off" ? ygT("выкл") : `за ${s.prefs.before} мин`,
    crs: s.prefs.order === "abc" ? ygT("по алфавиту") : ygT("по расписанию"),
    sys: `${s.lang} · ${SWN[s.accent.toUpperCase()] || ygT("свой")}`,
    acc: "AITU",
  };
  return <div className="ym-profile">
    <header className="ym-hd"><h1>{ygT("Профиль")}</h1></header>
    {loading ? (
      <div className="ym-sk-wrap"><div className="ym-sk-prof"><i className="ym-sk" style={{ width: 60, height: 60, borderRadius: 18 }} /><div style={{ flex: 1 }}><i className="ym-sk" style={{ width: "50%" }} /><i className="ym-sk" style={{ width: "70%" }} /></div></div><i className="ym-sk" style={{ height: 120, borderRadius: 18 }} /><i className="ym-sk" style={{ height: 230, borderRadius: 18 }} /></div>
    ) : (
      <div className="ym-profile-stack">
        <Profile big />
        <section aria-labelledby="mobile-settings">
          <h2 className="ym-cap" id="mobile-settings">{ygT("Настройки")}</h2>
          <div className="ym-group">{SECS.map((t) => (
            <button key={t.k} className="ym-gi" onClick={() => go("/settings?s=" + t.k, "push")}>
              <span className="ym-gi-ic" style={{ "--gc": t.gc } as React.CSSProperties}><Icon name={t.ic} fill /></span>
              <span className="ym-gi-l">{ygT(t.label)}</span>
              <span className="ym-gi-v">{val[t.k]}</span>
              <Icon className="ym-go" name="caret-right" />
            </button>
          ))}</div>
        </section>
        <section aria-labelledby="mobile-elective">
          <h2 className="ym-cap" id="mobile-elective">{ygT("Элективы")}</h2>
          <div className="ym-el" style={el ? { "--c": el.color } as React.CSSProperties : undefined}>
            {el && <span className="ym-code">{el.code}</span>}
            <div className="ym-tx"><b>{el ? el.name : ygT("Не выбраны")}</b>{el && <small>{el.teachers}</small>}</div>
            <button className="yg-set-btn" onClick={() => go("/onboarding?step=1")}>{ygT("Изменить")}</button>
          </div>
        </section>
        <section aria-labelledby="mobile-wall">
          <h2 className="ym-cap" id="mobile-wall">{ygT("Обои с расписанием")}</h2>
          <p className="ym-wall-note">{ygT("Картинка всей недели на экран блокировки — сверху остаётся место под часы.")}</p>
          <WallpaperButtons />
        </section>
        <div className="ym-group">
          <button className="ym-gi danger" onClick={() => void signOut({ callbackUrl: "/login" })}>
            <span className="ym-gi-ic" style={{ "--gc": "#FF7378" } as React.CSSProperties}><Icon name="sign-out" /></span>
            <span className="ym-gi-l">{ygT("Выйти из аккаунта")}</span>
          </button>
        </div>
      </div>
    )}
  </div>;
}
