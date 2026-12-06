import assert from "node:assert/strict";
import { chromium } from "playwright";
import { assertLocalDb, cleanupUsers, newUser } from "../e2e/harness.mjs";

const baseURL = process.env.E2E_BASE ?? "http://localhost:3100";
assert(["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname));
assertLocalDb();
const browser = await chromium.launch();
const errors = [];
try {
  const user = await newUser();
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const context = await browser.newContext({ baseURL, viewport, serviceWorkers: "block", reducedMotion: mobile ? "reduce" : "no-preference" });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await page.getByRole("button", { name: "Sign in with email" }).click();
    await page.locator("[name=identifier]").fill(user.email);
    await page.locator("[name=password]").fill(user.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByText("Да, всё верно", { exact: true }).click();
    await page.locator(".yg-eel").first().click();
    await page.getByRole("button", { name: "Дальше" }).click();
    await page.getByText("Пропустить", { exact: true }).click();
    await page.waitForURL("**/schedule");
    if (mobile) {
      await page.setViewportSize({ width: 320, height: 700 });
      const shortcut = page.getByRole("link", { name: "Открыть рабочее пространство" });
      await shortcut.waitFor();
      await shortcut.locator("img").evaluate(img => img.decode());
      assert(await page.locator(".ym-ni-l").evaluateAll(labels => labels.length === 4 &&
        labels.every(label => getComputedStyle(label).opacity === "1")));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await shortcut.click();
      await page.waitForURL("**/workspace");
      await page.locator(".ym-sc").evaluate(scroller => scroller.scrollTo(0, scroller.scrollHeight));
      await page.getByRole("button", { name: "Календарь", exact: true }).click();
      await page.waitForURL("**/schedule");
      await page.setViewportSize(viewport);
    }
    await page.getByRole("button", { name: "Дедлайны", exact: true }).click();
    await page.waitForURL("**/deadlines");
    await page.getByRole("button", { name: "Курсы", exact: true }).click();
    await page.getByRole("link", { name: "Экзамены и конспекты" }).click();
    await page.getByRole("heading", { name: "Your course library." }).waitFor();
    if (mobile) await page.getByRole("button", { name: "Профиль", exact: true }).click();
    await page.getByRole("button", { name: "Рабочее пространство", exact: true }).click();
    const directory = page.locator(".yg-directory");
    await directory.waitFor();
    assert.equal(await directory.locator("a").count(), 18);
    for (const group of await directory.locator("details").all()) {
      await group.locator("summary").click();
      assert(await group.locator("a").first().isVisible());
      await group.locator("summary").click();
    }
    await page.getByRole("link", { name: "Прогресс", exact: true }).click();
    await page.waitForURL("**/progress");
    await page.locator("#workspace-content h1").first().waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal((await context.request.get("/api/final-study")).status(), 200);
    console.log(mobile ? "390×844, reduced motion passed" : "1440×900 passed");
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  cleanupUsers();
}
