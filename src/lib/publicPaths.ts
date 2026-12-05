/**
 * Куда пускают без входа. Регистрация обязательна везде, кроме витрины и
 * юридических страниц; /login и /register публичные, иначе войти неоткуда.
 *
 * Список один на двоих: proxy.ts проверяет вход на сервере, SessionGuard —
 * в браузере, когда раздел открыт из кэша service worker'а и сервер его не
 * видел. Разойдись они — вышедший из аккаунта застрял бы в приложении.
 */
export const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/login/lms",
  "/register",
  "/forgot-password",
  // экран «Нет сети» из кэша service worker: ничего личного, нужен и гостю
  "/offline",
]);

/**
 * Нужен ли вход на этом адресе.
 *
 * /admin — своя дверь: туда пускают либо владельческий аккаунт, либо
 * логин с паролем консоли (см. lib/adminSession.ts), проверяет сама страница.
 */
export function needsLogin(pathname: string): boolean {
  return !(PUBLIC_PATHS.has(pathname) || pathname.startsWith("/admin"));
}
