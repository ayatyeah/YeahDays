/**
 * Вход в админку по логину и паролю — вторая дверь рядом с входом по
 * владельческому аккаунту (OWNER_EMAIL).
 *
 * Зачем вторая: владелец не всегда за своим телефоном, а консоль иногда
 * нужна с чужого компьютера, куда не хочется вводить личный аккаунт со
 * всеми задачами. Поэтому здесь отдельная короткая сессия ровно на
 * консоль: она ничего не знает про пользователя приложения и живёт 12
 * часов.
 *
 * Пароль лежит в переменных окружения, а НЕ в коде: пароль в репозитории
 * — это пароль, который знает каждый, кто видел исходники. Парольный вход
 * отключён, пока ADMIN_USER, ADMIN_PASSWORD и AUTH_SECRET не настроены.
 *
 * Кука подписана AUTH_SECRET (HMAC) — подделать её, не зная секрета,
 * нельзя, а хранить сессии в базе ради одной двери незачем.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "yg-admin";
const TTL_MS = 12 * 3600_000;

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value?.trim()) throw new Error("Admin session signing is not configured");
  return value;
}

/** Парольный вход требует явной конфигурации и секрета подписи. */
export function adminLoginConfigured(): boolean {
  return Boolean(process.env.ADMIN_USER?.trim() && process.env.ADMIN_PASSWORD?.trim() && process.env.AUTH_SECRET?.trim());
}

/** Сравнение без утечки времени: длина скрыта хешированием. */
function sameSecret(a: string, b: string): boolean {
  const ha = createHmac("sha256", secret()).update(a).digest();
  const hb = createHmac("sha256", secret()).update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function credentialsValid(username: string, password: string): boolean {
  if (!adminLoginConfigured()) return false;
  const user = process.env.ADMIN_USER!;
  const pass = process.env.ADMIN_PASSWORD!;
  return sameSecret(username.trim(), user) && sameSecret(password, pass);
}

function sign(expiresAt: number): string {
  return createHmac("sha256", secret()).update(`admin:${expiresAt}`).digest("base64url");
}

/** Значение куки: срок жизни плюс подпись. */
export function issueToken(now = Date.now()): { value: string; maxAgeSec: number } {
  if (!adminLoginConfigured()) throw new Error("Admin login is not configured");
  const expiresAt = now + TTL_MS;
  return { value: `${expiresAt}.${sign(expiresAt)}`, maxAgeSec: Math.floor(TTL_MS / 1000) };
}

export function tokenValid(token: string | undefined, now = Date.now()): boolean {
  if (!token || !adminLoginConfigured()) return false;
  const [rawExp, signature, extra] = token.split(".");
  if (extra !== undefined) return false;
  const expiresAt = Number(rawExp);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now || expiresAt > now + TTL_MS) return false;
  const expected = sign(expiresAt);
  if (!signature || !/^[A-Za-z0-9_-]{43}$/.test(signature) || signature.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

/** Есть ли у запроса живая админская кука. */
export async function hasAdminSession(): Promise<boolean> {
  try {
    const jar = await cookies();
    return tokenValid(jar.get(ADMIN_COOKIE)?.value);
  } catch {
    return false;
  }
}
