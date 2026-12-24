"use client";
/** Известные артисты — официальные ролики во встроенном плеере YouTube. Он обязан быть виден, поэтому играет только на этой странице. */
import { useCallback, useEffect, useRef, useState } from "react";
import { loadYouTube, type YouTubePlayer } from "@/lib/events/music";
import { CLIPS, youtubeId } from "@/lib/yg/music/clips";
import type { Clip } from "@/lib/yg/music/types";
import { useMusicLibrary } from "@/store/useMusicLibrary";
import { Icon } from "../Icon";
import { pause, usePlayer } from "./player";
import s from "./music.module.css";

function Stage({ clip, onEnd }: { clip: Clip; onEnd: () => void }) {
  const box = useRef<HTMLDivElement>(null), end = useRef(onEnd), player = useRef<YouTubePlayer | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    let live = true; const host = box.current;
    loadYouTube().then((YT) => {
      if (!live || !host) return;
      const mount = document.createElement("div"); host.replaceChildren(mount);
      player.current = new YT.Player(mount, { videoId: clip.id, host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: window.location.origin },
        events: { onReady: (e) => e.target.playVideo(), onStateChange: (e) => { if (e.data === 1) pause(); if (e.data === 0) end.current(); }, onError: () => setFailed(true) } });
    }).catch(() => live && setFailed(true));
    return () => { live = false; try { player.current?.destroy(); } catch { /* не успел создаться */ } player.current = null; host?.replaceChildren(); };
  }, [clip.id]);
  // Включили трек в плеере — ролик замолкает.
  useEffect(() => usePlayer.subscribe((p, o) => { if (p.playing && !o.playing) try { player.current?.pauseVideo(); } catch { /* ещё не готов */ } }), []);
  return <div className={s.stage} data-noswipe><div ref={box} />{failed && <p role="alert">Ролик не загрузился. <a href={`https://www.youtube.com/watch?v=${clip.id}`} target="_blank" rel="noopener noreferrer">Открыть на YouTube</a></p>}</div>;
}

export default function Clips({ only }: { only?: "mine" }) {
  const mine = useMusicLibrary((l) => l.clips), list = only ? mine : [...mine, ...CLIPS.filter((c) => !mine.some((m) => m.id === c.id))];
  const [now, setNow] = useState<Clip | null>(null), [link, setLink] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const top = useRef<HTMLElement>(null);
  const open = (c: Clip) => { pause(); setNow(c); top.current?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const after = useCallback(() => setNow((c) => { const i = list.findIndex((x) => x.id === c?.id); return list[i + 1] ?? null; }), [list]);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = youtubeId(link);
    if (!id) { setMsg("Это не ссылка на ролик YouTube"); return; }
    setBusy(true); setMsg("");
    try {
      const r = await fetch(`/api/music/youtube?id=${id}`), d = await r.json();
      if (!r.ok) setMsg(d.error ?? "YouTube не отвечает");
      else { useMusicLibrary.getState().clip(d.clip, true); setLink(""); }
    } catch { setMsg("Нет связи"); }
    setBusy(false);
  };
  if (only && !mine.length) return null;
  return (
    <section ref={top} className={s.sec}>
      <h2 className={s.cap}>{only ? "Мои ролики" : "Клипы · YouTube"}</h2>
      {now && <><Stage clip={now} onEnd={after} /><p className={s.stageTx}><span data-no-i18n><b>{now.title}</b> {now.artist}</span><button className={s.like} aria-label="Закрыть ролик" onClick={() => setNow(null)}><Icon name="x" /></button></p></>}
      <div className={s.clips}>
        {list.map((c) => <div key={c.id} className={s.clip} data-now={now?.id === c.id}>
          <button onClick={() => open(c)} aria-label={`Включить: ${c.title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className={s.clipPic}><img src={`https://i.ytimg.com/vi/${c.id}/mqdefault.jpg`} alt="" loading="lazy" draggable={false} /><Icon name="play" fill /></span>
            <b data-no-i18n>{c.title}</b><small data-no-i18n>{c.artist}</small>
          </button>
          {mine.some((m) => m.id === c.id) && <button className={s.clipX} aria-label="Удалить" onClick={() => { if (now?.id === c.id) setNow(null); useMusicLibrary.getState().clip(c, false); }}><Icon name="x" /></button>}
        </div>)}
      </div>
      {!only && <form className={s.find} onSubmit={add}><Icon name="link" /><input value={link} onChange={(e) => { setLink(e.target.value); setMsg(""); }} placeholder="Ссылка на ролик YouTube" aria-label="Ссылка на ролик YouTube" inputMode="url" autoComplete="off" maxLength={300} /><button disabled={busy || !link.trim()}>Добавить</button></form>}
      {msg && <p className={s.err} role="alert">{msg}</p>}
    </section>
  );
}
