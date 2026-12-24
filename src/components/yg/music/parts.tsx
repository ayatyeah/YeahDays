"use client";
/** Общие кирпичи YeahMusic: обложка, строка трека, эквалайзер. */
import { Icon } from "../Icon";
import type { Track } from "@/lib/yg/music/types";
import { clockOf } from "@/lib/yg/music/format";
import { useMusicLibrary } from "@/store/useMusicLibrary";
import { currentOf, playQueue, usePlayer } from "./player";
import s from "./music.module.css";

/* eslint-disable @next/next/no-img-element -- обложки уже нужного размера, а внешние приходят с чужих серверов */
export function Cover({ src, className = "", eager, on }: { src?: string; className?: string; eager?: boolean; on?: boolean }) {
  return <span className={`${s.cover} ${className}`} data-on={on} aria-hidden="true">{src ? <img src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} /> : <Icon name="headphones" fill />}</span>;
}
export const Eq = ({ on }: { on: boolean }) => <span className={s.eq} data-on={on} aria-hidden="true"><i /><i /><i /></span>;

export function LikeBtn({ track }: { track: Track }) {
  const on = useMusicLibrary((l) => l.likes.some((x) => x.id === track.id));
  return <button className={s.like} data-on={on} aria-pressed={on} aria-label={on ? "Убрать из любимого" : "В любимое"} onClick={() => useMusicLibrary.getState().like(track)}><Icon name="heart" fill={on} /></button>;
}
export function Row({ list, i, note, onRemove, num }: { list: Track[]; i: number; note?: string; onRemove?: () => void; num?: boolean }) {
  const t = list[i];
  const mine = usePlayer((p) => currentOf(p)?.id === t.id), playing = usePlayer((p) => currentOf(p)?.id === t.id && p.playing);
  const at = useMusicLibrary((l) => l.at[t.id]);
  const sub = note ?? t.artist;
  return (
    <li className={s.row} data-now={mine}>
      <button className={s.rowMain} onClick={() => playQueue(list, i)} aria-label={`${playing ? "Пауза" : "Слушать"}: ${t.title}`}>
        {num ? <span className={s.num}>{mine ? <Eq on={playing} /> : i + 1}</span> : <span className={s.thumb}><Cover src={t.cover} />{mine && <Eq on={playing} />}</span>}
        <span className={s.rowTx}><b data-no-i18n>{t.title}</b>{sub && <small data-no-i18n>{sub}</small>}{at && t.duration ? <i className={s.prog}><i style={{ transform: `scaleX(${Math.min(1, at / t.duration)})` }} /></i> : null}</span>
        {t.duration ? <time>{clockOf(t.duration)}</time> : null}
      </button>
      {onRemove ? <button className={s.like} aria-label="Удалить" onClick={onRemove}><Icon name="trash" /></button> : <LikeBtn track={t} />}
    </li>
  );
}
