/**
 * Консоль владельца: скрытый вход (десять нажатий по фону начального экрана), логин с паролем, выход.
 *
 * Дверь спрятана, но не заперта на честное слово: пароль проверяется на
 * сервере, попытки ограничены, кука подписана. Тесты проверяют и то, что
 * дверь открывается своим, и то, что чужим она не поддаётся.
 */

import { acceptPolicy, check, checkText, newUser, openSection, session, test } from "../harness.mjs";

test("Консоль: десять нажатий по фону начального экрана открывают вход в консоль", async () => {
  const { browser, page } = await session();
  await page.goto("/login", { waitUntil: "networkidle" });

  const logo = page.getByTestId("console-door");
  for (let i = 0; i < 10; i++) await logo.tap();
  await page.waitForURL(/\/admin\/login/, { timeout: 15_000 });
  check(true, "после десяти нажатий открылся вход в консоль");
  await browser.close();
});

test("Консоль: случайные редкие нажатия по фону никуда не уводят", async () => {
  const { browser, page } = await session();
  await page.goto("/login", { waitUntil: "networkidle" });

  const logo = page.getByTestId("console-door");
  // девять нажатий подряд — мало, а после паузы счёт начинается заново
  for (let i = 0; i < 9; i++) await logo.tap();
  await page.waitForTimeout(1200);
  for (let i = 0; i < 5; i++) await logo.tap();
  await page.waitForTimeout(500);
  check(!page.url().includes("/admin"), `остались на месте (${page.url()})`);
  await browser.close();
});

test("Консоль: чужой пароль не пускает, свой — пускает", async () => {
  const { browser, page } = await session();
  await page.goto("/admin/login", { waitUntil: "networkidle" });

  await page.fill('input[name="username"]', "admin");
  await page.fill('input[name="password"]', "не тот пароль");
  await page.tap('button[type=submit]');
  await page.getByText("Неверный логин или пароль").waitFor({ timeout: 15_000 });
  check(true, "неверная пара отклонена");

  await page.fill('input[name="password"]', "admin");
  await page.tap('button[type=submit]');
  await page.waitForURL(/\/admin$/, { timeout: 20_000 });
  await page.getByText("В сети сейчас").waitFor({ timeout: 15_000 });
  check(true, "консоль открылась");
  await checkText(
    page.locator("body"),
    "ADMIN_PASSWORD",
    "и честно предупреждает про запасной пароль",
  );
  await browser.close();
});

test("Консоль: без входа в консоль не попасть, а после выхода — снова", async () => {
  // Обычный пользователь приложения: вошёл, но владельцем не является.
  const user = await newUser();
  const { browser, page } = await session({ user });
  await openSection(page, "/admin");
  check(page.url().includes("/admin/login"), `отправили на вход (${page.url()})`);

  await page.fill('input[name="username"]', "admin");
  await page.fill('input[name="password"]', "admin");
  await page.tap('button[type=submit]');
  await page.waitForURL(/\/admin$/, { timeout: 20_000 });
  check(true, "по логину и паролю пустили");

  await page.getByRole("button", { name: "выйти" }).tap();
  await page.waitForURL(/\/admin\/login/, { timeout: 20_000 });
  await page.goto("/admin", { waitUntil: "networkidle" });
  check(page.url().includes("/admin/login"), "после выхода консоль снова закрыта");
  await browser.close();
});

/** Войти в консоль запасной парой admin/admin (так запущен сервер тестов). */
async function enterConsole(page) {
  await page.goto("/admin/login", { waitUntil: "networkidle" });
  await page.fill('input[name="username"]', "admin");
  await page.fill('input[name="password"]', "admin");
  await page.tap('button[type=submit]');
  await page.waitForURL(/\/admin$/, { timeout: 20_000 });
  await page.getByText("В сети сейчас").waitFor({ timeout: 15_000 });
}

test("Консоль: отдельная страница без разделов приложения, видно, кто в сети, а кто был час назад", async () => {
  // Статус берётся из учёта активности: у кого он включён — отметка времени,
  // у кого выключен — «нет данных».
  const online = await newUser();
  acceptPolicy(online, { enabled: true, lastTick: Date.now() - 20_000 });
  const away = await newUser();
  acceptPolicy(away, { enabled: true, lastTick: Date.now() - 61 * 60_000 });
  const unknown = await newUser();

  const { browser, page } = await session();
  await enterConsole(page);
  const nav = await page.getByText("Сообщество", { exact: true }).count();
  check(nav === 0, "вокруг консоли нет вкладок приложения");

  const row = async (user) => {
    await page.getByPlaceholder("Имя, почта или логин").fill(user.email);
    const card = page.locator("div.rounded-2xl:visible", { hasText: user.email }).last();
    await card.waitFor({ timeout: 10_000 });
    return card.innerText();
  };
  check((await row(online)).includes("в сети"), "активный 20 секунд назад — «в сети»");
  check((await row(away)).includes("1 ч назад"), "активный час назад — «1 ч назад»");
  check((await row(unknown)).includes("нет данных"), "без учёта активности — «нет данных»");

  await page.getByPlaceholder("Имя, почта или логин").fill("");
  await page.getByRole("button", { name: /^В сети · \d+/ }).tap();
  const body = await page.locator("body").innerText();
  check(body.includes(online.email) && !body.includes(away.email) && !body.includes(unknown.email), "фильтр «В сети» оставляет только тех, кто сейчас в приложении");
  await browser.close();
});

test("Консоль: данные пользователей отдаются только со входом", async () => {
  const user = await newUser();
  const { browser, page } = await session({ user });
  const status = await page.evaluate(async () => (await fetch("/api/owner/users")).status);
  check(status === 403, `без входа в консоль список пользователей закрыт (ответ ${status})`);
  await browser.close();
});
