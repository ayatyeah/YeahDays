"use client";
import { signIn } from "next-auth/react";

/** /register — окно справа от входа. Логика та же: /api/auth/register, затем автовход. */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { credentialsSignIn, warmSignIn } from "@/lib/fastSignIn";
import { BtnTex, Scramble } from "../fx";
import { Icon } from "../Icon";
import { EntryView, useEntryPage } from "./EntryStage";
import { useAfterSignIn, useMicrosoft } from "./signin";
import { CardTop, Field, FormError, MsMark, PasswordField, Spinner, StrengthMeter } from "./ui";

export default function Register() {
  const e = useEntryPage("register");
  const router = useRouter();
  const ms = useMicrosoft();
  const after = useAfterSignIn();
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void warmSignIn(); }, []);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    setError(null);
    if (p1 !== p2) { setError("Passwords don't match"); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: String(form.get("name") ?? "").trim(), email, username: String(form.get("username") ?? "").trim(), password: p1, birthYear: String(form.get("birthYear") ?? "") }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) { setError(json.error ?? "Couldn't create the account"); setBusy(false); return; }
    } catch {
      setError("No connection. Try again."); setBusy(false);
      return;
    }
    // Аккаунт создан, даже если отдельный автовход не удался.
    if (await credentialsSignIn(email, p1).catch(() => false)) void after();
    else router.replace(e.hrefOf("email"));
  }

  return (
    <EntryView wide lang="en">
      <CardTop onBack={e.back} />
      <h1>Create account</h1>
      <button className="yg-ep" onClick={() => void ms.start(e.callbackUrl)} disabled={ms.busy} style={{ marginTop: 22 }}>
        <BtnTex /><MsMark />{ms.busy ? <span>Opening Microsoft…</span> : <Scramble text="Continue with Microsoft AITU" delay={500} hover />}
      </button>
      {ms.error && <div style={{ marginTop: 10 }}><FormError>{ms.error}</FormError></div>}
      <button type="button" className="yg-eb sec" onClick={() => void signIn("google", { callbackUrl: e.callbackUrl })}>Continue with Google</button>
        <div className="yg-ediv">or with email</div>
      <form className="yg-eform" style={{ marginTop: 0 }} onSubmit={submit} method="post">
        <Field label="Name" icon="user" name="name" autoComplete="given-name" maxLength={40} required />
        <Field label="Email" icon="envelope-simple" name="email" type="email" autoComplete="email" required />
        <div className="yg-erow2">
          <Field label="Username" icon="at" name="username" autoComplete="username" maxLength={20} required />
          <Field label="Birth year" icon="cake" name="birthYear" type="number" inputMode="numeric" required />
        </div>
        <PasswordField label="Password" name="password" autoComplete="new-password" required minLength={8} value={p1} onChange={(ev) => setP1(ev.target.value)} />
        <StrengthMeter value={p1} />
        <PasswordField label="Repeat password" name="confirm" autoComplete="new-password" required minLength={8} value={p2} onChange={(ev) => setP2(ev.target.value)} ok={!!p2 && p1 === p2} invalid={!!p2 && p2.length >= p1.length && p1 !== p2} />
        {error && <FormError>{error}</FormError>}
        <button className="yg-eb pri" type="submit" disabled={busy} style={{ marginTop: 6 }}>
          {busy ? <><Spinner />Creating…</> : <>Create account<Icon name="arrow-right" /></>}
        </button>
      </form>
      <p className="yg-efoot">Have an account? <button className="yg-elnk" onClick={() => e.go("email")}>Sign in</button></p>
    </EntryView>
  );
}
