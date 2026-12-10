"use client";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { clearSchedule, currentSubscription, permissionState, pushSupported, requestPermission, subscribeToPush, unsubscribeFromPush } from "@/lib/notify";
import { reminderPrefs, type YgReminders } from "@/lib/yg/reminders";
import { useYgStore } from "@/store/useYgStore";
import { useCopy } from "@/i18n/useCopy";

export default function ReminderSettings({ mobile }: { mobile?: boolean }) {
  const t = useCopy();
  const uid = useSession().data?.user?.id;
  const current = useRef(uid); current.current = uid;
  const [prefs, setPrefs] = useState<YgReminders | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setPrefs(null); setError(""); setBusy(false);
    void Promise.all([
      fetch("/api/account/reminders", { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]) }).then(async r => { if (!r.ok) throw new Error(); return r.json(); }),
      currentSubscription(),
    ]).then(([data, sub]) => {
      if (controller.signal.aborted) return;
      const next = reminderPrefs(data.prefs); setPrefs(next); setSubscribed(!!sub);
      for (const key of ["push", "before", "teams", "dl", "quiet"] as const) useYgStore.getState().setPref(key, next[key]);
    }).catch(() => { if (!controller.signal.aborted) setError("Не удалось загрузить напоминания"); });
    return () => controller.abort();
  }, [uid, attempt]);
  const save = async (patch: Partial<YgReminders>) => {
    if (!prefs || busy || !uid) return;
    const owner = uid, next = { ...prefs, ...patch };
    setBusy(true); setError("");
    let newSubscription = false;
    try {
      if (patch.push === true) {
        if (!pushSupported()) throw new Error("Push недоступен: проверь установку приложения и настройку сервера");
        if (await requestPermission() !== "granted") throw new Error("Разреши уведомления в настройках браузера");
        if (current.current !== owner) return;
        if (!await subscribeToPush(9)) throw new Error("Не удалось подключить уведомления");
        newSubscription = !subscribed;
      }
      if (current.current !== owner) return;
      const r = await fetch("/api/account/reminders", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prefs: next }), signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error("Не удалось сохранить напоминания");
      if (current.current !== owner) return;
      setPrefs(next);
      for (const key of ["push", "before", "teams", "dl", "quiet"] as const) useYgStore.getState().setPref(key, next[key]);
      if (patch.push === true) setSubscribed(true);
      if (patch.push === false) {
        // Server master switch is saved first: failed device cleanup cannot keep delivery enabled.
        await clearSchedule(); await unsubscribeFromPush(); setSubscribed(false);
      }
    } catch (e) {
      if (newSubscription) await unsubscribeFromPush().catch(() => {});
      if (current.current === owner) setError((e as Error).message);
    } finally { if (current.current === owner) setBusy(false); }
  };
  const row = (label: string, body: React.ReactNode, sub?: string) => <div key={label} className={mobile ? "ym-srow wrap" : "yg-set-row"}><div className="yg-set-l"><b>{t(label)}</b>{sub && <small>{t(sub)}</small>}</div><div className={mobile ? "ym-srow-r" : "yg-set-r"}>{body}</div></div>;
  const toggle = (key: "teams" | "quiet", label: string) => row(label, <button className="yg-sw" role="switch" aria-label={t(label)} aria-checked={prefs?.[key] ?? false} disabled={busy || !prefs} onClick={() => void save({ [key]: !prefs?.[key] })}><i /></button>);
  return <div className={mobile ? "ym-fade ym-setcard" : "yg-set-card"}>
    {error && <p role="alert">{t(error)}{!prefs && <button onClick={() => setAttempt(n => n + 1)}>{t("Повторить")}</button>}</p>}
    {!prefs ? <p role="status">{t("Загружаем настройки…")}</p> : <>
      {row("Уведомления в браузере", <button className="yg-sw" role="switch" aria-label={t("Уведомления в браузере")} aria-checked={prefs.push && subscribed} disabled={busy} onClick={() => void save({ push: !(prefs.push && subscribed) })}><i /></button>, permissionState() === "denied" ? "Разреши уведомления в настройках браузера" : "Настройки сохраняются в аккаунте; разрешение выдаётся на устройстве")}
      {row("Перед парой", <div className="yg-set-seg">{(["off", "5", "10", "15"] as const).map(v => <button key={v} disabled={busy} aria-pressed={prefs.before === v} onClick={() => void save({ before: v })}>{v === "off" ? t("Выкл") : v + " " + t("мин")}</button>)}</div>)}
      {toggle("teams", "Всегда напоминать о Teams")}
      {row("Перед дедлайном", <div className="yg-chips">{([["d3", "За 3 дня"], ["d1", "За сутки"], ["h3", "За 3 часа"], ["h1", "За час"]] as const).map(([key, label]) => <button key={key} disabled={busy} className="yg-chip" aria-pressed={prefs.dl[key]} onClick={() => void save({ dl: { ...prefs.dl, [key]: !prefs.dl[key] } })}>{t(label)}</button>)}</div>)}
      {toggle("quiet", "Тихие часы")}
      <p className="yg-set-note">{t("Тихие часы")}: 23:00–08:00</p>
    </>}
  </div>;
}
