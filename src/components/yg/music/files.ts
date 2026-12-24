"use client";
import { useEffect, useState } from "react";
import { fromName, readId3 } from "@/lib/yg/music/id3";
import type { Track } from "@/lib/yg/music/types";

/** Свои файлы: лежат в IndexedDB этого устройства, на сервер не уходят и другим аккаунтам не видны. */
interface Row { id: string; owner: string; title: string; artist: string; duration?: number; at: number; blob: Blob }
export const MAX_FILE = 80 * 1024 * 1024;
const urls = new Map<string, string>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());
let opening: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("yg-music", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" }).createIndex("owner", "owner");
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = null; }; ok(r.result); };
    r.onerror = () => no(r.error);
  }).catch((e) => { opening = null; throw e; });
  return opening;
}
async function run<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const tx = (await db()).transaction("files", mode), req = act(tx.objectStore("files"));
  return new Promise((ok, no) => { tx.oncomplete = () => ok(req ? req.result : undefined); tx.onerror = tx.onabort = () => no(tx.error); });
}
const rows = async (owner: string) => ((await run<Row[]>("readonly", (s) => s.index("owner").getAll(owner))) ?? []).sort((a, b) => b.at - a.at);
function urlOf(r: Row) { let u = urls.get(r.id); if (!u) urls.set(r.id, (u = URL.createObjectURL(r.blob))); return u; }
/** Адрес своего файла: известен, если список файлов уже открывали (плеер грузит его при входе). */
export const fileUrl = (id: string) => urls.get(id) ?? "";

function lengthOf(blob: Blob): Promise<number | undefined> {
  return new Promise((ok) => {
    const a = new Audio(), u = URL.createObjectURL(blob);
    const done = (v?: number) => { clearTimeout(t); URL.revokeObjectURL(u); ok(v); };
    const t = setTimeout(() => done(), 5000);
    a.preload = "metadata";
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) ? Math.round(a.duration) : undefined);
    a.onerror = () => done(-1);
    a.src = u;
  });
}
/** Добавить файлы. Возвращает, сколько легло и почему остальные нет. */
export async function addFiles(owner: string, list: File[]): Promise<{ added: number; error: string }> {
  let added = 0, error = "";
  void navigator.storage?.persist?.().catch(() => {});
  for (const f of list) {
    if (f.size > MAX_FILE) { error = "Файл больше 80 МБ"; continue; }
    const duration = await lengthOf(f);
    if (duration === -1) { error = "Этот формат браузер не играет"; continue; }
    const tag = readId3(await f.slice(0, 512 * 1024).arrayBuffer()), name = fromName(f.name);
    const row: Row = { id: `file-${crypto.randomUUID()}`, owner, title: tag.title || name.title, artist: tag.artist || name.artist, duration, at: Date.now() + added, blob: f };
    try { await run("readwrite", (s) => { s.put(row); }); added++; } catch { error = "На устройстве не хватает места"; break; }
  }
  if (added) changed();
  return { added, error };
}
export async function removeFile(id: string) {
  await run("readwrite", (s) => { s.delete(id); });
  const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id); }
  changed();
}
/** Удаление аккаунта: стереть и его файлы. */
export async function clearFiles(owner: string) {
  try { for (const r of await rows(owner)) await removeFile(r.id); } catch { /* базы нет — стирать нечего */ }
}
export function useFiles(owner: string | null): { files: Track[]; ready: boolean } {
  const [state, setState] = useState<{ owner: string | null; files: Track[] } | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => {
      if (!owner) return;
      rows(owner).then((l) => live && setState({ owner, files: l.map((r): Track => ({ id: r.id, title: r.title, artist: r.artist, duration: r.duration, src: urlOf(r), kind: "file", from: "mine" })) }))
        .catch(() => live && setState({ owner, files: [] }));
    };
    load(); listeners.add(load);
    return () => { live = false; listeners.delete(load); };
  }, [owner]);
  return state && state.owner === owner ? { files: state.files, ready: true } : { files: [], ready: false };
}
