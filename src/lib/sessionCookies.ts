const sessionCookie = /^(?:__Secure-)?authjs\.session-token(?:\.\d+)?=/;

/** Read-only requests must not restore a session cookie after a concurrent logout. */
export function withoutSessionRenewal(response: Response): Response {
  const cookies = response.headers.getSetCookie();
  const retained = cookies.filter((cookie) => {
    return !sessionCookie.test(cookie) || /^\S+?=;/.test(cookie);
  });
  if (retained.length === cookies.length) return response;

  const headers = new Headers(response.headers);
  headers.delete("set-cookie");
  for (const cookie of retained) headers.append("set-cookie", cookie);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
