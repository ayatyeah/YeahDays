import { describe, expect, it } from "vitest";
import { AttachmentError, cleanName, readAttachments, sniff } from "./chatAttachments";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const file = (bytes: Uint8Array | string, name: string, type = "") => new File([bytes as BlobPart], name, { type });

describe("вложения ИИ-чата", () => {
  it("определяет тип по содержимому, а не по имени", () => {
    expect(sniff(png)?.mime).toBe("image/png");
    expect(sniff(new TextEncoder().encode("%PDF-1.7"))?.kind).toBe("pdf");
    expect(sniff(new TextEncoder().encode("MZ\x90\x00"))).toBeNull();
  });
  it("пропускает картинку и текст, отдаёт только метаданные для истории", async () => {
    const { meta, parts } = await readAttachments([file(png, "фото.png"), file("print(1)", "a.py")]);
    expect(meta.map((m) => m.kind)).toEqual(["image", "text"]);
    expect(parts[1].mime).toBe("text/plain");
  });
  it("не верит расширению и Content-Type", async () => {
    await expect(readAttachments([file("MZ\x90\x00binary", "virus.png", "image/png")])).rejects.toBeInstanceOf(AttachmentError);
    await expect(readAttachments([file(new Uint8Array([0x61, 0, 0x62]), "x.txt")])).rejects.toBeInstanceOf(AttachmentError);
  });
  it("ограничивает число и размер", async () => {
    await expect(readAttachments(Array.from({ length: 5 }, (_, i) => file(png, i + ".png")))).rejects.toThrow("не больше 4");
    await expect(readAttachments([file(new Uint8Array(5 * 1024 * 1024 + 1), "big.txt")])).rejects.toThrow("больше 5 МБ");
  });
  it("чистит имя от путей и невидимых символов", () => {
    expect(cleanName("../../etc/pass‮wd.txt")).toBe("passwd.txt");
  });
});
