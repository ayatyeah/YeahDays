import { describe, expect, it } from "vitest";
import { withoutSessionRenewal } from "./sessionCookies";

describe("withoutSessionRenewal", () => {
  it("keeps session data and unrelated cookies without refreshing the session token", async () => {
    const headers = new Headers({ "cache-control": "private, no-store" });
    headers.append("set-cookie", "__Secure-authjs.session-token.0=renewed; Path=/; HttpOnly; Secure");
    headers.append("set-cookie", "__Host-authjs.csrf-token=csrf; Path=/; HttpOnly; Secure");
    const response = withoutSessionRenewal(Response.json({ user: { name: "Test" } }, { headers }));

    expect(response.headers.getSetCookie()).toEqual([
      "__Host-authjs.csrf-token=csrf; Path=/; HttpOnly; Secure",
    ]);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ user: { name: "Test" } });
  });

  it("preserves instructions to remove expired or invalid session cookies", () => {
    const response = new Response(null, {
      headers: { "set-cookie": "authjs.session-token=; Max-Age=0; Path=/; HttpOnly" },
    });

    expect(withoutSessionRenewal(response)).toBe(response);
  });

  it("preserves the Next.js proxy pass-through response", () => {
    const response = new Response(null, {
      headers: {
        "x-middleware-next": "1",
        "set-cookie": "authjs.session-token=renewed; Path=/; HttpOnly",
      },
    });
    const filtered = withoutSessionRenewal(response);

    expect(filtered.headers.get("x-middleware-next")).toBe("1");
    expect(filtered.headers.getSetCookie()).toEqual([]);
  });
});
