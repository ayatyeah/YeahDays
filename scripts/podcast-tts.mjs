// Озвучка подкаста «SQAT вслух» двумя голосами Gemini.
//
//   node scripts/podcast-tts.mjs            — выпуски, которых ещё нет
//   node scripts/podcast-tts.mjs sqat-04    — один выпуск заново
//   node scripts/podcast-tts.mjs --mix      — только пересобрать m4a из готовых WAV
//
// Ключи — ~/.config/yeahgrind/gemini-keys (вне репозитория, не печатать). Весь
// выпуск уходит одним запросом: так голоса и темп одинаковы от начала до конца.
// WAV — в ~/.cache/yg-music/podcast; из них собираются public/yeahmusic/podcast/*.m4a
// (заставка — кусочек своего же лоу-фая, громкость −16 LUFS).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { EPISODES } from "./podcast/sqat.mjs";

const WAV = join(homedir(), ".cache/yg-music/podcast"), OUT = "public/yeahmusic/podcast", META = "src/lib/yg/music/podcast.json";
const JINGLE = "public/yeahmusic/study/night-library.m4a";
mkdirSync(WAV, { recursive: true }); mkdirSync(OUT, { recursive: true });
const arg = process.argv[2];
const keys = readFileSync(join(homedir(), ".config/yeahgrind/gemini-keys"), "utf8").split(/\s+/).filter(Boolean);
const MODELS = ["gemini-2.5-pro-preview-tts", "gemini-2.5-flash-preview-tts"];
const WHO = { "Д": ["Дана", "Kore"], "М": ["Марк", "Puck"] };
const STYLE = "Озвучь диалог двух ведущих студенческого подкаста: живо, тепло, с юмором, в бодром разговорном темпе, по-русски. Дана объясняет уверенно, Марк любопытный и немного ироничный. Английские термины произноси по-английски, чётко.";
const wavOf = (e) => join(WAV, `${e.id}.wav`);
const dead = new Set();

async function speak(e, slot) {
  const text = `${STYLE}\n${e.lines.map(([w, t]) => `${WHO[w][0]}: ${t}`).join("\n")}`;
  const body = JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { multiSpeakerVoiceConfig: { speakerVoiceConfigs: Object.values(WHO).map(([speaker, voiceName]) => ({ speaker, voiceConfig: { prebuiltVoiceConfig: { voiceName } } })) } } } });
  const chars = e.lines.reduce((a, l) => a + l[1].length, 0);
  for (const model of MODELS) for (let i = 0; i < keys.length; i++) {
    const k = (slot + i) % keys.length, tag = `${model}#${k}`;
    for (let n = 0; n < 3 && !dead.has(tag); n++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "x-goog-api-key": keys[k], "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(300_000) }).catch((x) => ({ ok: false, status: 0, text: async () => String(x) }));
      if (r.status === 429) {
        const t = await r.text();
        if (/PerDay/i.test(t) || n === 2) { dead.add(tag); console.log(`квота ${tag} кончилась`); break; }
        await new Promise((ok) => setTimeout(ok, (Number(/"retryDelay":\s*"(\d+)/.exec(t)?.[1] ?? 30) + 2) * 1000)); continue;
      }
      if (!r.ok) { console.log(`${e.id} ${tag}: ${r.status} ${(await r.text()).slice(0, 120)}`); break; }
      const data = (await r.json()).candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData.data;
      const pcm = data && Buffer.from(data, "base64"), sec = pcm ? pcm.length / 48000 : 0;
      // Живая речь — 11–20 знаков в секунду; заметно короче — модель оборвала выпуск, длиннее — зациклилась.
      if (!pcm || sec < chars / 21 || sec > chars / 9) { console.log(`${e.id} ${tag}: странная длина ${sec.toFixed(0)} с на ${chars} знаков, ещё раз`); continue; }
      writeFileSync(wavOf(e) + ".pcm", pcm);
      execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", wavOf(e) + ".pcm", wavOf(e)]);
      console.log(`${e.id}: ${sec.toFixed(0)} с, ${tag}`); return true;
    }
  }
  console.log(`${e.id}: НЕ озвучен`); return false;
}

if (arg !== "--mix") {
  const queue = EPISODES.filter((e) => (arg ? e.id === arg : !existsSync(wavOf(e))));
  await Promise.all(keys.slice(0, 4).map(async (_, slot) => { for (let e; (e = queue.shift()); ) await speak(e, slot); }));
}
const meta = [];
if (existsSync(JINGLE)) for (const e of EPISODES) {
  if (!existsSync(wavOf(e))) continue;
  const out = join(OUT, `${e.id}.m4a`);
  // Заставка 4 с: музыка одна, потом уходит под первую фразу.
  execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", "24", "-t", "7", "-i", JINGLE, "-i", wavOf(e), "-filter_complex",
    "[0:a]aresample=44100,pan=mono|c0=.5*c0+.5*c1,volume=0.7,afade=t=in:d=0.3,afade=t=out:st=2.6:d=4[m];[1:a]aresample=44100,silenceremove=start_periods=1:start_threshold=-45dB,adelay=3200[v];[v][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100[a]",
    "-map", "[a]", "-c:a", "aac", "-b:a", "72k", "-movflags", "+faststart", out]);
  const d = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], { encoding: "utf8" }));
  meta.push({ id: e.id, title: e.title, lecture: e.lecture, duration: Math.round(d) });
}
if (meta.length) { mkdirSync("src/lib/yg/music", { recursive: true }); writeFileSync(META, JSON.stringify(meta, null, 1) + "\n"); console.log(`собрано выпусков: ${meta.length} из ${EPISODES.length}`); }
