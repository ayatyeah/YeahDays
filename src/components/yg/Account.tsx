"use client";

/**
 * /account — профиль, способы входа, Moodle, устройства и данные.
 * Те же API, что и раньше: /api/account (выгрузка и удаление),
 * /api/account/providers и /password, /api/account/lms, /api/push/devices.
 */

import { useStudyStore } from "@/store/useStudyStore";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { signOut } from "@/lib/signOut";
import { clearAccountBrowserData } from "@/lib/accountBrowserData";
import { clearFiles } from "@/components/yg/music/files";
import { Icon } from "./Icon";
import { useBack, useYg } from "./state";

interface Lms { connected: boolean; microsoftLinked: boolean; lastSyncedAt: string | null; lastError: string | null }
interface Device { id: string; label: string; enabled: boolean; updatedAt: number }

function ago(ts: number | string | null): string {
  if (!ts) return "ещё не обновлялось";
  const min = Math.round((Date.now() - new Date(ts).getTime()) / 60000);
  if (min < 1) return "только что";
  if (min < 60) return min + " мин назад";
  const h = Math.round(min / 60);
  if (h < 24) return h + " ч назад";
  return Math.round(h / 24) + " дн назад";
}

const deviceIcon = (label: string) => (/iphone|android|mobile|телефон/i.test(label) ? "device-mobile" : "laptop");

export default function Account() {
  const { isMob, go, toast } = useYg();
  useBack(isMob ? () => go("/profile", "pop") : null);
  const { data: session } = useSession();
  const name = session?.user?.name?.trim() || session?.user?.email?.split("@")[0] || "Студент";
  const email = session?.user?.email ?? "";
  const [lms, setLms] = useState<Lms | null>(null);
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [gone, setGone] = useState<Record<string, boolean>>({});
  const [syncing, setSyncing] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const get = async <T,>(url: string): Promise<T | null> => { try { const r = await fetch(url, { cache: "no-store" }); return r.ok ? ((await r.json()) as T) : null; } catch { return null; } };
    const [l, p, d] = await Promise.all([get<Lms>("/api/account/lms"), get<{ hasPassword: boolean }>("/api/account/providers"), get<{ devices: Device[] }>("/api/push/devices")]);
    setLms(l); setHasPassword(p ? p.hasPassword : null); setDevices(d ? d.devices : []); setLoaded(true);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const sync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const r = await fetch("/api/account/lms", { method: "POST" });
      const data = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) toast(data.error || "Не получилось обновить");
      await load();
    } finally { setSyncing(false); }
  };

  const removeDevice = async (id: string) => {
    setGone((g) => ({ ...g, [id]: true }));
    const r = await fetch("/api/push/devices", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    if (!r?.ok) { setGone((g) => ({ ...g, [id]: false })); toast("Не получилось отключить"); return; }
    window.setTimeout(() => setDevices((list) => (list ?? []).filter((x) => x.id !== id)), 340);
  };

  const exportData = async () => {
    try {
      const r = await fetch("/api/account");
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(new Blob([JSON.stringify(await r.json(), null, 2)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "yeahgrind-export.json"; a.click();
      URL.revokeObjectURL(url);
    } catch { toast("Не получилось выгрузить"); }
  };

  return (
    <div className="yg-acc">
      {isMob && <button className="ym-back" onClick={() => go("/profile", "pop")}><Icon name="caret-left" />Профиль</button>}
      <h1 className="yg-acc-h">Аккаунт</h1>
      <section className="yg-acc-prof"><span className="yg-acc-av">{name.slice(0, 1).toUpperCase()}</span><div><b>{name}</b>{email && <small>{email}</small>}</div></section>

      <h2 className="yg-acc-cap">Вход</h2>
      <div className="yg-acc-grp">
        <div className="yg-acc-it">
          <span className="yg-acc-ic" style={{ ["--gc" as string]: "#7088FF" }}><span className="yg-acc-ms" aria-hidden="true"><i /><i /><i /><i /></span></span>
          <span className="yg-acc-tx"><b>Microsoft AITU</b><Status on={lms?.microsoftLinked} loading={!loaded} on1="Подключён" off="Не привязан" /></span>
          {lms && !lms.microsoftLinked && <a className="yg-acc-sb" href="/login/lms?callbackUrl=%2Faccount"><Icon name="link" /><span>Привязать</span></a>}
        </div>
        <div className="yg-acc-it">
          <span className="yg-acc-ic" style={{ ["--gc" as string]: "#A1A1AA" }}><Icon name="key" /></span>
          <span className="yg-acc-tx"><b>Почта и пароль</b><Status on={hasPassword} loading={!loaded} on1="Пароль задан" off="Не задан" /></span>
          <button className="yg-acc-sb" onClick={() => setPwOpen(true)}><Icon name="lock-simple" /><span>{hasPassword ? "Сменить" : "Задать пароль"}</span></button>
        </div>
      </div>

      <h2 className="yg-acc-cap">Moodle</h2>
      <div className="yg-acc-grp">
        <div className="yg-acc-it">
          <span className="yg-acc-ic" style={{ ["--gc" as string]: "#FFB86B" }}><Icon name="plugs-connected" /></span>
          <span className="yg-acc-tx"><b>Дедлайны из LMS</b>
            {!lms ? <span className="yg-acc-st off"><i />{loaded ? "Нет связи" : "…"}</span>
              : lms.connected ? <span className={"yg-acc-st" + (lms.lastError ? " warn" : "")}><i />{syncing ? "Синхронизация…" : lms.lastError ? "Ошибка обновления" : "Обновлено " + ago(lms.lastSyncedAt)}</span>
              : <span className="yg-acc-st off"><i />Не подключено</span>}
          </span>
          {lms?.connected
            ? <button className={"yg-acc-sb" + (syncing ? " spin" : "")} onClick={() => void sync()} disabled={syncing}><Icon name="arrows-clockwise" /><span>Обновить</span></button>
            : <button className="yg-acc-sb" onClick={() => go("/settings?s=crs&lms=1")}><Icon name="plugs-connected" /><span>Подключить</span></button>}
        </div>
      </div>

      <h2 className="yg-acc-cap">Устройства</h2>
      <div className="yg-acc-grp">
        {devices === null && <div className="yg-acc-it"><span className="yg-acc-tx"><small>Загрузка…</small></span></div>}
        {devices?.length === 0 && <div className="yg-acc-it"><span className="yg-acc-ic" style={{ ["--gc" as string]: "#5EE6D0" }}><Icon name="bell" /></span><span className="yg-acc-tx"><b>Уведомления не включены</b><small>Включаются в настройках напоминаний</small></span></div>}
        {devices?.map((d) => (
          <div key={d.id} className={"yg-acc-it" + (gone[d.id] ? " out" : "")}>
            <span className="yg-acc-ic" style={{ ["--gc" as string]: "#5EE6D0" }}><Icon name={deviceIcon(d.label)} /></span>
            <span className="yg-acc-tx"><b>{d.label}</b><small>{d.enabled ? "Уведомления включены" : "Уведомления выключены"} · {ago(d.updatedAt)}</small></span>
            <button className="yg-acc-sb icon" onClick={() => void removeDevice(d.id)} aria-label={"Отключить " + d.label}><Icon name="x" /></button>
          </div>
        ))}
      </div>

      <h2 className="yg-acc-cap">Данные</h2>
      <div className="yg-acc-grp">
        <div className="yg-acc-it">
          <span className="yg-acc-ic" style={{ ["--gc" as string]: "#B79CFF" }}><Icon name="download-simple" /></span>
          <span className="yg-acc-tx"><b>Скачать мои данные</b><small>JSON</small></span>
          <button className="yg-acc-sb" onClick={() => void exportData()}><Icon name="download-simple" /><span>Скачать</span></button>
        </div>
        <div className="yg-acc-it">
          <span className="yg-acc-ic" style={{ ["--gc" as string]: "#FF5A5F" }}><Icon name="trash" /></span>
          <span className="yg-acc-tx"><b>Удалить аккаунт</b><small>Навсегда, со всеми данными</small></span>
          <button className="yg-acc-sb danger" onClick={() => setDelOpen(true)}><Icon name="trash" /><span>Удалить</span></button>
        </div>
      </div>

      <button className="yg-acc-out" onClick={() => void signOut({ callbackUrl: "/login" })}><Icon name="sign-out" />Выйти</button>

      {pwOpen && <PasswordDialog hasPassword={!!hasPassword} onClose={() => setPwOpen(false)} onDone={() => { setPwOpen(false); setHasPassword(true); toast("Пароль сохранён"); }} />}
      {delOpen && <DeleteDialog userId={session?.user?.id} onClose={() => setDelOpen(false)} />}
    </div>
  );
}

function Status({ on, loading, on1, off }: { on: boolean | null | undefined; loading: boolean; on1: string; off: string }) {
  if (loading) return <span className="yg-acc-st off"><i />…</span>;
  if (on === null || on === undefined) return <span className="yg-acc-st off"><i />Нет связи</span>;
  return <span className={"yg-acc-st" + (on ? "" : " off")}><i />{on ? on1 : off}</span>;
}

function Dialog({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="yg-acc-scrim" onClick={onClose}>
      <div className="yg-acc-dlg" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

function PasswordDialog({ hasPassword, onClose, onDone }: { hasPassword: boolean; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError(null);
    try {
      const r = await fetch("/api/account/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: f.get("current") ?? undefined, newPassword: f.get("next") }) });
      const data = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) { setError(data.error || "Не получилось"); setBusy(false); return; }
      onDone();
    } catch { setError("Нет связи"); setBusy(false); }
  };
  return (
    <Dialog title={hasPassword ? "Сменить пароль" : "Задать пароль"} onClose={onClose}>
      <p>Чтобы входить по почте, а не только через Microsoft.</p>
      <form onSubmit={submit} className="yg-acc-form">
        {hasPassword && <label className="yg-acc-in"><span>Текущий пароль</span><input name="current" type="password" autoComplete="current-password" required /></label>}
        <label className="yg-acc-in"><span>Новый пароль</span><input name="next" type="password" autoComplete="new-password" minLength={8} required /></label>
        {error && <p className="yg-acc-err" role="alert">{error}</p>}
        <div className="yg-acc-acts"><button type="button" onClick={onClose}>Отмена</button><button type="submit" className="pri" disabled={busy}>{busy ? "Сохраняю…" : "Сохранить"}</button></div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ userId, onClose }: { userId?: string; onClose: () => void }) {
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const del = async () => {
    setBusy(true); setError(null);
    try {
      const r = await fetch("/api/account", { method: "DELETE" });
      if (!r.ok) throw new Error();
      // Локальные данные тоже стираем, иначе синхронизация вернёт их обратно.
      try { if (userId) { useStudyStore.getState().forget(userId); clearAccountBrowserData(userId, localStorage, sessionStorage); await clearFiles(userId); } } catch { /* хранилище недоступно */ }
      await signOut({ callbackUrl: "/login" });
    } catch { setError("Не удалось удалить. Попробуй ещё раз."); setBusy(false); }
  };
  return (
    <Dialog title="Удалить аккаунт?" onClose={onClose}>
      <p>Расписание, дедлайны и прогресс удалятся без возврата — на сервере и на этом устройстве. Напиши <b>удалить</b>, чтобы подтвердить.</p>
      <label className="yg-acc-in"><span>Подтверждение</span><input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></label>
      {error && <p className="yg-acc-err" role="alert">{error}</p>}
      <div className="yg-acc-acts"><button onClick={onClose}>Отмена</button><button className="del" onClick={() => void del()} disabled={busy || word.trim().toLowerCase() !== "удалить"}>{busy ? "Удаляю…" : "Удалить"}</button></div>
    </Dialog>
  );
}
