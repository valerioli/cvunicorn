import assert from "node:assert/strict";
import test from "node:test";
import { chooseLanguage, localizePortfolio } from "../src/app/valerio-original/localize";
import { NextRequest } from "next/server";
import { GET } from "../src/app/valerio-original/[[...path]]/route";

const page = `<!doctype html><html lang="en"><head>
<title>Valerio Li — Writings</title><meta name="description" content="Archive">
</head><body><div class="topin"><nav class="nav"><a href="#work">WORK</a></nav></div>
<a href="writings.html">VIEW ALL &#8599;</a><p>New projects</p>
<div onclick="window.location.href='kol-radar.html'">DEMO</div>
<a href="https://example.org/a?lang=en">DETAILS &#8599;</a>
<img src="headshot.jpg" alt="Valerio Li"><script>const label='WORK';</script></body></html>`;

test("Valerio locale priority is URL, preference, browser, then English", () => {
  assert.equal(chooseLanguage("zh", "en", "en"), "zh");
  assert.equal(chooseLanguage("en", "zh", "zh-CN"), "en");
  assert.equal(chooseLanguage(null, "en", "zh-CN"), "en");
  assert.equal(chooseLanguage("unsupported", undefined, "en;q=0.3, zh-CN;q=0.9"), "zh");
  assert.equal(chooseLanguage(null, undefined, "fr,zh;q=0"), "en");
  assert.equal(chooseLanguage(null), "en");
});

test("Portfolio mirror serves language-specific markup and links with no shared caching", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    new Response(page, { headers: { "content-type": "text/html" } }));
  const request = new NextRequest("https://valerio.cvunicorn.com/?lang=zh");
  const res = await GET(request, { params:Promise.resolve({}) });
  const html = await res.text();
  assert.equal(res.headers.get("content-language"), "zh-CN");
  assert.match(res.headers.get("cache-control")!, /private/);
  assert.equal(res.cookies.get("valerio_lang")?.value, "zh");
  assert.match(html, /lang="zh-CN"/);
  assert.match(html, /href="#work">经历/);
  assert.match(html, /<title>Valerio Li — 文章与小说/);
  assert.match(html, /href="\/valerio-original\/writings.html\?lang=zh"/);
  assert.match(html, /<a href="\/valerio-original\/kol-radar.html\?lang=zh">互动演示<\/a>/);
  assert.match(html, /href="https:\/\/example.org\/a\?lang=en"/);
  assert.match(html, /src="\/valerio-original\/headshot.jpg"/);
  assert.match(html, /const label='WORK'/);
  assert.match(html, /New projects/);
  assert.match(html, /aria-current="true">中文/);
  const en = localizePortfolio(page,"writings.html","en");
  assert.match(en, /aria-current="true">EN/);
  assert.match(en, />WORK</);
  assert.equal(localizePortfolio(page,"other.html","zh"),page);
});

test("Radar copy translates UI messages while preserving program keys", () => {
  const fixture = "<html><body><script>const obj={tiktok:'Douyin', status:'Scanning', text:'Transcribing new videos…'}</script></body></html>";
  const translated = localizePortfolio(fixture, "kol-radar.html", "zh");
  assert.match(translated, /tiktok:"抖音", status:'Scanning', text:"正在转写新视频…"/);
  assert.match(localizePortfolio(fixture, "kol-radar.html", "en"), /tiktok:'Douyin'/);
});
