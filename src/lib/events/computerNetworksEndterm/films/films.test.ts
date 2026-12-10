import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import films from "./manifest.json";
import storyboard from "./storyboard.json";
import { event } from "../event";

describe("endterm film delivery", () => {
  it("ships a playable artifact and ordered chapters for each lecture part", () => {
    expect(films.map(f => f.partId)).toEqual(event.lectures.flatMap(l => l.parts.map(p => p.id)));
    for (const film of films) {
      expect(film.duration).toBeGreaterThan(60);
      expect(film.chapters[0].start).toBe(0);
      expect(film.chapters.length).toBe(storyboard.find(f => f.module === film.module)!.scenes.length);
      for (let i = 1; i < film.chapters.length; i++) {
        expect(film.chapters[i].start).toBeGreaterThan(film.chapters[i - 1].start);
        expect(film.chapters[i].start).toBeLessThan(film.duration);
      }
      for (const src of [film.src, film.poster, film.captions, film.transcript]) expect(statSync(`public${src}`).size).toBeGreaterThan(100);
      expect(readFileSync(`public${film.src}`).subarray(4, 8).toString()).toBe("ftyp");
      expect(readFileSync(`public${film.captions}`, "utf8")).toMatch(/^WEBVTT\n\n00:00:/);
      expect(readFileSync(`public${film.transcript}`, "utf8")).toContain(film.chapters.at(-1)!.title);
    }
  });
  it("keeps the complete authored course within its speech budget", () => {
    expect(storyboard).toHaveLength(9);
    expect(storyboard.reduce((n, film) => n + film.scenes.reduce((m, s) => m + s.voice.length, 0), 0)).toBeLessThan(30000);
    for (const film of storyboard) for (const scene of film.scenes) {
      expect(scene.voice.length).toBeGreaterThan(100);
      expect(scene.items.length).toBeGreaterThan(1);
      expect(scene.takeaway).toBeTruthy();
    }
  });
});
