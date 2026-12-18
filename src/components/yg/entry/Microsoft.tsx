"use client";

/**
 * /login/lms — окно Microsoft AITU (впереди и выше начального экрана).
 * Сюда попадают, если вход Microsoft нужно объяснить отдельно: он ещё не
 * настроен на сервере или его привязывают к уже вошедшему профилю.
 */

import { useEffect, useState } from "react";
import { getProviders, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeCallbackUrl } from "@/lib/fastSignIn";
import { BtnTex, Scramble } from "../fx";
import { YgMark } from "../Icon";
import { EntryView, useEntryPage } from "./EntryStage";
import { useMicrosoft } from "./signin";
import { CardTop, FormError, MsMark, Spinner } from "./ui";

export default function Microsoft() {
  const e = useEntryPage("ms");
  const params = useSearchParams();
  const router = useRouter();
  const { status } = useSession();
  const ms = useMicrosoft({ onMsPage: true });
  const [available, setAvailable] = useState<boolean | null>(null);
  const linking = status === "authenticated";
  const callbackUrl = safeCallbackUrl(params.get("callbackUrl"), linking ? "/settings" : "/schedule");

  useEffect(() => {
    let alive = true;
    getProviders().then((p) => { if (alive) setAvailable(!!p?.["microsoft-entra-id"]); }).catch(() => { if (alive) setAvailable(false); });
    return () => { alive = false; };
  }, []);

  return (
    <EntryView lang="en">
      <CardTop onBack={linking ? () => router.push(callbackUrl) : e.back} right={<span />} />
      <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div className="yg-hand" aria-hidden="true"><span className="yg-node"><YgMark size={34} /></span><span className="yg-wire" /><span className="yg-node"><MsMark /></span></div>
        <h1>{linking ? "Link Microsoft AITU" : "Sign in with Microsoft AITU"}</h1>
        <p className="yg-esub">{linking ? "Microsoft will be linked to the profile you're signed in to." : "Use your university account. A profile is created on the first sign-in."}</p>
        {available === false
          ? <div style={{ marginTop: 22, width: "100%" }}><FormError>Microsoft sign-in isn&apos;t set up yet. Use email for now.</FormError></div>
          : (
            <button className="yg-ep" onClick={() => void ms.start(callbackUrl)} disabled={!available || ms.busy || status === "loading"} style={{ marginTop: 26 }}>
              <BtnTex />
              {ms.busy || available === null ? <><Spinner /><span>{ms.busy ? "Opening Microsoft…" : "Checking…"}</span></> : <><MsMark /><Scramble text={linking ? "Link Microsoft" : "Continue to Microsoft"} delay={400} hover /></>}
            </button>
          )}
        {ms.error && <div style={{ marginTop: 10, width: "100%" }}><FormError>{ms.error}</FormError></div>}
        <p className="yg-enote">Deadlines come from the LMS calendar: connect it later in Settings → Courses.</p>
      </div>
      <p className="yg-efoot">Have a password? <button className="yg-elnk" onClick={() => e.go("email")}>Sign in with email</button></p>
    </EntryView>
  );
}
