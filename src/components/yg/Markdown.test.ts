import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import Markdown, { parseBlocks } from "./Markdown";

const html = (t: string) => renderToStaticMarkup(createElement(Markdown, { text: t }));

describe("markdown ответов ИИ", () => {
  it("разбирает блоки", () => {
    expect(parseBlocks("# Тема\n\n- раз\n- два\n\n1. а\n2. б\n\n```js\nx()\n```").map((b) => b.t)).toEqual(["h", "ul", "ol", "code"]);
  });
  it("жирный, курсив, код, ссылки", () => {
    expect(html("**TCP** и *UDP*, `ping`")).toContain("<strong>TCP</strong> и <em>UDP</em>, <code>ping</code>");
    expect(html("[док](https://ex.com)")).toContain('href="https://ex.com"');
  });
  it("не пропускает HTML и опасные ссылки", () => {
    const out = html('<img src=x onerror=alert(1)> [x](javascript:alert(1))');
    expect(out).not.toContain("<img");
    expect(out).not.toContain('href="javascript');
  });
  it("незакрытый блок кода при печати — код до конца", () => {
    expect(parseBlocks("```\nlet a")[0]).toEqual({ t: "code", lang: "", text: "let a" });
  });
});
