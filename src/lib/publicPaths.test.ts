import { expect, it } from "vitest";
import { needsLogin } from "./publicPaths";

it("вход, регистрация и юридические страницы открыты, разделы приложения — только после входа", () => {
  expect(needsLogin("/login")).toBe(false);
  expect(needsLogin("/register")).toBe(false);
  expect(needsLogin("/admin/login")).toBe(false);
  expect(needsLogin("/account")).toBe(true);
});
