"use client";

/**
 * /forgot-password — окно слева от входа. Сайт не шлёт письма и SMS: это не
 * автосброс, а заявка (PasswordResetRequest), которую владелец разбирает
 * вручную в /admin и отвечает в Telegram.
 */

import { useState } from "react";
import { EntryView, useEntryPage } from "./EntryStage";
import { CardTop, Field, FormError, Spinner } from "./ui";

export default function Forgot() {
  const e = useEntryPage("forgot");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    setError(null); setBusy(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), phone: form.get("phone"), birthYear: form.get("birthYear"), telegram: form.get("telegram") }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) { setError(json.error ?? "Couldn't send the request"); setBusy(false); return; }
      setSent(true);
    } catch {
      setError("No connection. Try again."); setBusy(false);
    }
  }

  return (
    <EntryView lang="en">
      <CardTop onBack={e.back} />
      <h1>Forgot password?</h1>
      <p className="yg-esub">Leave your contacts. The password is reset by hand, and you get a message on Telegram.</p>
      {sent ? (
        <div className="yg-esent" role="status">
          <svg className="yg-draw" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" /><path d="M20 33l8 8 16-17" /></svg>
          <b>Request sent</b><span>Expect a Telegram message soon.</span>
        </div>
      ) : (
        <form className="yg-eform" onSubmit={submit} method="post">
          <Field label="Account email" icon="envelope-simple" name="email" type="email" autoComplete="email" required autoFocus />
          <Field label="Phone" icon="phone" name="phone" type="tel" autoComplete="tel" required />
          <div className="yg-erow2">
            <Field label="Birth year" icon="cake" name="birthYear" type="number" inputMode="numeric" required />
            <Field label="Telegram" icon="telegram-logo" name="telegram" required />
          </div>
          {error && <FormError>{error}</FormError>}
          <button className="yg-eb pri" type="submit" disabled={busy} style={{ marginTop: 6 }}>{busy ? <><Spinner />Sending…</> : "Send request"}</button>
        </form>
      )}
      <p className="yg-efoot">Remember it? <button className="yg-elnk" onClick={() => e.go("email")}>Sign in</button></p>
    </EntryView>
  );
}
