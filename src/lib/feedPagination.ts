export function commentCursor(row: { id: string; createdAt: Date }): string {
  return Buffer.from(JSON.stringify([row.createdAt.toISOString(), row.id])).toString("base64url");
}
export function parseCommentCursor(raw: string | null): { createdAt: Date; id: string } | null {
  if (!raw) return null;
  if (raw.length > 256 || !/^[a-zA-Z0-9_-]+$/.test(raw)) throw new Error("cursor");
  const data = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as unknown;
  if (!Array.isArray(data) || data.length !== 2 || typeof data[0] !== "string" || !/^\d{4}-\d\d-\d\dT/.test(data[0]) || !Number.isFinite(Date.parse(data[0])) || typeof data[1] !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(data[1])) throw new Error("cursor");
  return { createdAt: new Date(data[0]), id: data[1] };
}
