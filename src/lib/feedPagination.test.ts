import { expect, it } from "vitest";
import { commentCursor, parseCommentCursor } from "./feedPagination";
it("roundtrips a stable date/id cursor and rejects malformed input", () => {
 const row={id:"comment-id-123",createdAt:new Date("2026-12-10T20:00:00Z")};
 expect(parseCommentCursor(commentCursor(row))).toEqual(row);
 expect(parseCommentCursor(null)).toBeNull();
 for(const raw of ["%%%", "a".repeat(300),Buffer.from(JSON.stringify(["bad",123])).toString("base64url")])expect(()=>parseCommentCursor(raw)).toThrow();
});
