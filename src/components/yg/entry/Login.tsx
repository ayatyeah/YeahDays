"use client";
import { signIn } from "next-auth/react";

/**
 * /login: начальный экран (слово YEAHGRIND в пространстве и кнопки)
 * и вход по почте — соседняя точка впереди. Экран входа всегда на английском.
 * Консоль спрятана: десять нажатий по пустому месту начального экрана.
 */

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { credentialsSignIn, warmSignIn } from "@/lib/fastSignIn";
import { oauthErrorMessage } from "@/lib/oauthErrors";
import { BtnTex, Scramble, spotMove } from "../fx";
import { Icon } from "../Icon";
import { EntryView, useEntry, useEntryPage, type Station } from "./EntryStage";
import { useAfterSignIn, useMicrosoft } from "./signin";
import { CardTop, Field, FormError, MsMark, PasswordField, Spinner } from "./ui";

export default function Login() {
  const params = useSearchParams();
  const initial: Station = params.get("m") === "email" ? "email" : "start";
  const e = useEntryPage(initial);
  const station = e.station ?? initial;
  const providerError = oauthErrorMessage(params.get("error"));
  return station === "email" ? <EmailCard key="email" /> : <Start key="start" providerError={providerError} />;
}

function Start({ providerError }: { providerError: string | null }) {
  const e = useEntry();
  const ms = useMicrosoft();
  const taps = useRef<number[]>([]);
  const intro = e.dir === "init";
  // Скрытая дверь в консоль: 10 нажатий по фону подряд; пауза больше секунды сбрасывает счёт.
  const tap = (ev: React.MouseEvent) => {
    if ((ev.target as HTMLElement).closest("button, a")) return;
    const now = Date.now(), last = taps.current[taps.current.length - 1] ?? 0;
    taps.current = now - last > 1000 ? [now] : taps.current.concat(now);
    if (taps.current.length >= 10) { taps.current = []; e.go("console"); }
  };
  const err = ms.error ?? providerError;
  return (
    <EntryView start lang="en">
      <div className="yg-ev-start-hit" data-testid="console-door" onClick={tap} style={{ position: "absolute", inset: 0 }} />
      <h1 className="yg-sr">YeahGrind</h1>
      <div className="yg-ecta">
        <button className="yg-ep" onClick={() => void ms.start(e.callbackUrl)} disabled={ms.busy}>
          <BtnTex /><MsMark />
          {ms.busy ? <span>Opening Microsoft…</span> : <Scramble text="Sign in with Microsoft AITU" delay={intro ? 1300 : 150} hover />}
        </button>
        <button className="yg-eg" disabled={!e.station} onClick={() => e.go("email")} onMouseMove={spotMove}>
          <Scramble text="Sign in with email" delay={intro ? 1410 : 260} hover />
        </button>
        <button type="button" className="yg-eb sec" onClick={() => void signIn("google", { callbackUrl: e.callbackUrl })}>Continue with Google</button>
        <p className="yg-eno">No account? <button className="yg-elnk" onClick={() => e.go("register")}>Create one</button></p>
        <a className="yg-elnk dim" href="/welcome">About YeahGrind</a>
        {err && <FormError>{err}</FormError>}
      </div>
    </EntryView>
  );
}

function EmailCard() {
  const e = useEntry();
  const ms = useMicrosoft();
  const after = useAfterSignIn();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => { void warmSignIn(); }, []);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    setBusy(true); setError(null);
    try {
      if (!(await credentialsSignIn(String(form.get("identifier") ?? ""), String(form.get("password") ?? "")))) {
        setError("Wrong email or password"); setTries((n) => n + 1); setBusy(false);
        return;
      }
    } catch {
      setError("No connection. Try again."); setBusy(false);
      return;
    }
    void after();
  }

  return (
    <EntryView lang="en">
      <CardTop onBack={e.back} />
      <h1>Sign in</h1>
      <form className="yg-eform" onSubmit={submit} method="post">
        {/* key по числу попыток — поле заново «встряхивается» на каждой ошибке */}
        <Field key={"id" + tries} label="Email or username" icon="at" name="identifier" type="text" autoComplete="username" required autoFocus invalid={!!error} />
        <PasswordField key={"pw" + tries} label="Password" name="password" autoComplete="current-password" required invalid={!!error} />
        <div className="yg-elinks"><button type="button" className="yg-elnk dim" onClick={() => e.go("forgot")}>Forgot password?</button></div>
        {error && <FormError>{error}</FormError>}
        <button className="yg-eb pri" type="submit" disabled={busy}>
          {busy ? <><Spinner />Signing in…</> : <>Sign in<Icon name="arrow-right" /></>}
        </button>
      </form>
      <div className="yg-ediv">or</div>
      <button className="yg-eb sec" onClick={() => void ms.start(e.callbackUrl)} onMouseMove={spotMove} disabled={ms.busy}>
        <MsMark />{ms.busy ? "Opening Microsoft…" : "Sign in with Microsoft AITU"}
      </button>
      {ms.error && <div style={{ marginTop: 10 }}><FormError>{ms.error}</FormError></div>}
      <p className="yg-efoot">No account? <button className="yg-elnk" onClick={() => e.go("register")}>Create one</button></p>
    </EntryView>
  );
}
