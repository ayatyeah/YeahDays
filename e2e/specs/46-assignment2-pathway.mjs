import { mkdirSync } from "node:fs";
import { check, newUser, session, test } from "../harness.mjs";

test("Assignment 2 pathway check-in and budget", async () => {
  const user = await newUser();
  const { page, browser } = await session({
    serviceWorkers: "block",
    initScript: () => localStorage.setItem("yg-locale", JSON.stringify({ state: { locale: "ru" }, version: 0 })),
  });
  try {
    const csrf = await page.request.get("/api/auth/csrf");
    const { csrfToken } = await csrf.json();
    const signIn = await page.request.post("/api/auth/callback/credentials", {
      form: { identifier: user.email, password: user.password, csrfToken },
      headers: { "X-Auth-Return-Redirect": "1" },
    });
    const { url } = await signIn.json();
    check(signIn.ok() && url && !new URL(url).searchParams.has("error"), "temporary learner authenticated through Auth.js");
    await page.goto("/learn/new", { waitUntil: "networkidle" });
    await page.getByLabel("Цель").fill("Подготовиться к мидтерму по SQL");
    await page.getByRole("button", { name: "Построить траекторию" }).click();
    await page.waitForURL(/\/learn\/g\/[^/]+$/, { timeout: 60_000 });
    await page.getByRole("button", { name: "Пропустить", exact: true }).click();

    for (const minutes of [5, 15]) {
      if (minutes === 15) await page.getByRole("button", { name: "Изменить", exact: true }).click();
      await page.getByRole("button", { name: "Хорошо", exact: true }).click();
      await page.getByRole("button", { name: `${minutes} мин`, exact: true }).click();
      const responseReady = page.waitForResponse((res) => res.request().method() === "POST" && /\/api\/path\/goals\/[^/]+$/.test(new URL(res.url()).pathname));
      await page.getByRole("button", { name: "Собрать план на сегодня" }).click();
      const response = await responseReady;
      check(response.ok(), `check-in POST succeeded for ${minutes} min`);
      const { plan, planSummary } = await response.json();
      check(plan.length > 0 && plan.every((item) => item.reason.text), "eligible plan contains a reason");
      const used = plan.reduce((sum, item) => sum + item.plannedMinutes, 0);
      check(used > 0 && used <= minutes && planSummary.usedMinutes === used, "computed minutes match planned steps");
      const remaining = minutes - used;
      check(planSummary.remainingMinutes === remaining, "remaining minutes match the budget");
      await page.getByText(`${used} из ${minutes} мин`, { exact: true }).waitFor();
      await page.reload();
      await page.getByText(`${used} из ${minutes} мин`, { exact: true }).waitFor();
      check(true, "budget and used minutes persisted across reload");
      if (remaining > 0) await page.getByText(`Свободно: ${remaining} мин`, { exact: true }).waitFor();
    }
    mkdirSync("e2e/.out", { recursive: true });
    await page.screenshot({ path: "e2e/.out/assignment2-pathway.png" });
    await page.locator(".path-plan-item").first().getByRole("link", { name: "Начать" }).click();
    await page.waitForURL(/\/learn\/g\/[^/]+\/u\/[^/]+$/);
    await page.getByText(/Абзац 1 юнита/).waitFor({ timeout: 30_000 });
    check(true, "learner started the recommended unit");
  } finally {
    await browser.close();
  }
});
