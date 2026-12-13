import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { assertLocalDb, BASE, cleanupUsers, newUser, sql } from "./harness.mjs";

assert(["localhost", "127.0.0.1"].includes(new URL(BASE).hostname));
assertLocalDb();
const engine = process.env.E2E_ENGINE === "webkit" ? webkit : chromium;
const browser = await engine.launch();
const errors = [];
const elective = Promise.withResolvers();
try {
  const user = await newUser();
  sql(`UPDATE "User" SET "ygElective" = 'te' WHERE id = '${user.id}'`);
  const context = await browser.newContext({
    baseURL: BASE,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const csrf = await (await context.request.get("/api/auth/csrf")).json();
  const login = await context.request.post("/api/auth/callback/credentials", {
    form: { csrfToken: csrf.csrfToken, identifier: user.email, password: user.password, callbackUrl: `${BASE}/schedule` },
    headers: { "X-Auth-Return-Redirect": "1" },
  });
  assert.equal(login.ok(), true);
  assert.equal((await (await context.request.get("/api/auth/session")).json()).user.id, user.id);

  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("yg-prefs", "{");
    localStorage.setItem("yeahdays-store", "{");
  });
  await page.route("**/api/elective", async (route) => {
    await elective.promise;
    await route.continue();
  });

  const requested = page.waitForRequest("**/api/elective", { timeout: 5000 });
  await page.goto("/schedule", { waitUntil: "domcontentloaded" });
  const nav = page.getByRole("navigation", { name: "Разделы" });
  const plan = nav.getByRole("button", { name: "План", exact: true });
  const courses = nav.getByRole("button", { name: "Курсы", exact: true });
  await plan.click({ trial: true, timeout: 5000 });
  await requested;

  // Release a long press on the active tab, then tap another tab immediately.
  const p = await plan.boundingBox();
  const c = await courses.boundingBox();
  assert(p && c);
  await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2);
  await page.mouse.down();
  await page.locator(".ym-nav.scrub").waitFor({ timeout: 3000 });
  await page.mouse.up();
  await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2);
  await page.waitForURL("**/courses", { timeout: 5000 });
  await page.locator(".yg-course-folder").first().waitFor({ timeout: 5000 });
  const electiveFolder = page.locator(".yg-course-folder strong").filter({ hasText: "Technological Entrepreneurship" });
  assert.equal(await electiveFolder.count(), 0);

  elective.resolve();
  await electiveFolder.waitFor({ timeout: 5000 });
  assert.deepEqual(errors, []);
  console.log("PASS: workspace loads with invalid local storage, and a tap after a long press opens Courses during a slow elective request");
} finally {
  elective.resolve();
  await browser.close();
  cleanupUsers();
}
