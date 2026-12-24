import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLLECTIONS, card, collectionById } from "./catalog";
import { CLIPS, youtubeId } from "./clips";
import { clockOf } from "./format";
import { fromName, readId3 } from "./id3";
import { PICKED_SHOWS, safeUrl, toEpisode, toShow } from "./shows";
import { makeOrder } from "@/components/yg/music/player";
import { parseMusic } from "@/store/useMusicLibrary";

const local = (u: string) => "public" + decodeURI(u);
describe("каталог YeahMusic", () => {
  const tracks = COLLECTIONS.flatMap((c) => c.tracks);
  it("каждый свой звук и обложка лежат в public, id не повторяются", () => {
    expect(tracks.filter((t) => t.src.startsWith("/") && !(existsSync(local(t.src)) && statSync(local(t.src)).size > 10_000)).map((t) => t.src)).toEqual([]);
    expect([...COLLECTIONS.map((c) => c.cover), ...tracks.map((t) => t.cover!)].filter((c) => c.startsWith("/") && !existsSync(local(c)))).toEqual([]);
    expect(new Set(tracks.map((t) => t.id)).size).toBe(tracks.length);
    expect(new Set(COLLECTIONS.map((c) => c.id)).size).toBe(COLLECTIONS.length);
  });
  it("музыка для учёбы, разборы и истории на месте", () => {
    expect(collectionById("study")?.tracks).toHaveLength(8);
    expect(COLLECTIONS.filter((c) => c.kind === "story")).toHaveLength(6);
    for (const c of COLLECTIONS) { expect(c.tracks.length).toBeGreaterThan(0); expect(c.id).toMatch(/^[a-z0-9-]+$/); expect(card(c).duration).toBeGreaterThan(60); for (const t of c.tracks) expect(t.from).toBe(c.id); }
  });
});
describe("ссылки YouTube", () => {
  it("достаёт код ролика и не принимает чужие адреса", () => {
    for (const u of ["dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?si=x", "youtube.com/watch?v=dQw4w9WgXcQ&t=3", "https://m.youtube.com/shorts/dQw4w9WgXcQ", "https://music.youtube.com/watch?v=dQw4w9WgXcQ"]) expect(youtubeId(u)).toBe("dQw4w9WgXcQ");
    for (const u of ["", "привет", "https://evil.com/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ", "https://youtube.com/watch?v=short", "javascript:alert(1)"]) expect(youtubeId(u)).toBeNull();
    for (const c of CLIPS) expect(youtubeId(c.id)).toBe(c.id);
  });
});
describe("внешние подкасты", () => {
  const show = { collectionId: 7, collectionName: " Подкаст ", artistName: "Автор", artworkUrl600: "http://a.b/c.jpg", trackCount: 3 };
  it("чистит ответ каталога", () => {
    expect(toShow(show)).toEqual({ id: 7, title: "Подкаст", author: "Автор", cover: "https://a.b/c.jpg", episodes: 3 });
    expect(toShow({ ...show, collectionId: "x" })).toBeNull();
    expect(safeUrl("javascript:alert(1)")).toBe(""); expect(safeUrl(null)).toBe("");
    expect(new Set(PICKED_SHOWS).size).toBe(PICKED_SHOWS.length);
  });
  it("берёт только звуковые выпуски", () => {
    const s = toShow(show)!, e = { kind: "podcast-episode", trackId: 9, trackName: "Выпуск", episodeUrl: "http://a.b/1.mp3", trackTimeMillis: 61_000, releaseDate: "2026-12-01T00:00:00Z" };
    expect(toEpisode(e, s)).toMatchObject({ id: "pod-9", src: "https://a.b/1.mp3", duration: 61, kind: "episode", from: "p/7", date: "2026-12-01" });
    expect(toEpisode({ ...e, episodeContentType: "video" }, s)).toBeNull();
    expect(toEpisode({ ...e, episodeUrl: "" }, s)).toBeNull();
  });
});
describe("свои файлы", () => {
  const frame = (id: string, body: number[]) => [...id].map((c) => c.charCodeAt(0)).concat([0, 0, 0, body.length, 0, 0], body);
  const tag = (...f: number[][]) => { const b = f.flat(); return new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, b.length >> 7, b.length & 127, ...b, ...Array(20).fill(0)]).buffer; };
  it("читает метку, в том числе русскую в windows-1251", () => {
    expect(readId3(tag(frame("TIT2", [0, 0xcf, 0xe5, 0xf1, 0xed, 0xff]), frame("TPE1", [3, 0x41, 0x42])))).toEqual({ title: "Песня", artist: "AB" });
    expect(readId3(new ArrayBuffer(0))).toEqual({}); expect(readId3(new Uint8Array(64).fill(0xff).buffer)).toEqual({});
  });
  it("разбирает имя файла", () => {
    expect(fromName("Ninety One - Bari Biled.mp3")).toEqual({ artist: "Ninety One", title: "Bari Biled" });
    expect(fromName("запись_урока.m4a")).toEqual({ artist: "", title: "запись урока" });
  });
});
describe("плеер и медиатека", () => {
  it("перемешивает без потерь, выбранный трек первый", () => {
    expect(makeOrder(4, 2, false)).toEqual([0, 1, 2, 3]);
    for (let i = 0; i < 20; i++) { const o = makeOrder(8, 5, true); expect(o[0]).toBe(5); expect([...o].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); }
  });
  it("битые данные не ломают медиатеку", () => {
    for (const raw of [null, "", "{", "[]", '"x"', '{"likes":5,"at":{"a":"b","c":12},"rate":9,"volume":7}']) { const d = parseMusic(raw); expect(d.likes).toEqual([]); expect(d.rate).toBe(1); expect(d.volume).toBeLessThanOrEqual(1); }
    expect(parseMusic('{"at":{"a":"b","c":12}}').at).toEqual({ c: 12 });
    expect(parseMusic('{"likes":[{"id":"yeah-shum"},{"id":"study-steppe"}]}').likes).toEqual([{ id: "study-steppe" }]);
  });
  it("время", () => { expect(clockOf(65)).toBe("1:05"); expect(clockOf(3661)).toBe("1:01:01"); expect(clockOf(NaN)).toBe("0:00"); });
});
