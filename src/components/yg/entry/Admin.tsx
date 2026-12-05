"use client";

/**
 * /admin/login — консоль (точка ниже начального экрана). Ссылок на неё в
 * интерфейсе нет: прямой адрес или десять нажатий по фону начального
 * экрана. Это не защита (защита — пароль и лимит попыток), а гигиена.
 */

import { useState } from "react";
import { Icon } from "../Icon";
import { EntryView, useEntryPage } from "./EntryStage";
import { CardTop, Field, FormError, PasswordField, Spinner } from "./ui";

export default function Admin() {
  const e = useEntryPage("console");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: String(form.get("username") ?? ""), password: String(form.get("password") ?? "") }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!json.ok) { setError(json.error ?? "Не получилось"); setTries((n) => n + 1); setBusy(false); return; }
      // Полная загрузка: в кэше роутера лежит прежний ответ «/admin → на вход».
      e.warp(() => window.location.replace("/admin"));
    } catch {
      setError("Нет связи"); setBusy(false);
    }
  }

  return (
    <EntryView lang="ru">
      <CardTop onBack={() => e.go("start")} backLabel="Назад" right={<span className="yg-shield"><Icon name="shield-check" /></span>} />
      <h1>Консоль</h1>
      <form className="yg-eform" onSubmit={submit} method="post">
        <Field key={"u" + tries} label="Логин" icon="user" name="username" autoComplete="off" required autoFocus invalid={!!error} />
        <PasswordField key={"p" + tries} label="Пароль" icon="key" name="password" autoComplete="current-password" required invalid={!!error} showLabel="Показать пароль" hideLabel="Скрыть пароль" />
        {error && <FormError>{error}</FormError>}
        <button className="yg-eb pri" type="submit" disabled={busy} style={{ marginTop: 6 }}>{busy ? <><Spinner />Проверяю…</> : "Войти"}</button>
      </form>
    </EntryView>
  );
}
