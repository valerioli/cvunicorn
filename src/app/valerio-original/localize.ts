import { parse, parseFragment, serialize, type DefaultTreeAdapterMap } from "parse5";
import copy from "./zh.json";
import { languageStyle, positionScript } from "./switcher";

type Element = DefaultTreeAdapterMap["element"];
type Node = DefaultTreeAdapterMap["node"];
export type Language = "en" | "zh";
const texts = new Map(Object.entries(copy.text));
const labels = new Map(Object.entries(copy.attributes));
const descriptions: Record<string, string> = {
  "index.html": "Valerio Li，Questant 独立开发者。在奢侈品零售、数字化转型和 AI 增长领域有 15 年以上经验，曾任 YOOX NET-A-PORTER 总经理、LVMH 旗下 Loewe 数字业务负责人及 Infini 首席营销官。",
  "writings.html": "Valerio Li 的文章与小说。阅读关于 Web3、支付、稳定币与金融市场的观察，以及用 0xVava 笔名创作的中文短篇。",
  "kol-radar.html": "AI 博主雷达互动演示。跟踪抖音和哔哩哔哩上的 AI 创作者，提炼视频要点、分析评论并发现选题。",
};

export function chooseLanguage(query: string | null, saved?: string, preferred = ""): Language {
  if (query === "en" || query === "zh") return query;
  if (saved === "en" || saved === "zh") return saved;
  const languages = preferred.split(",").map((part) => {
    const [tag, weight = "1"] = part.trim().toLowerCase().split(/;\s*q=/);
    return { lang: tag.split("-")[0], q: Number(weight) };
  }).filter(({ lang, q }) => (lang === "zh" || lang === "en") && q > 0);
  return languages.sort((a,b) => b.q - a.q)[0]?.lang === "zh" ? "zh" : "en";
}

// Match whole display strings only. Never translate property names, selectors,
// numeric measurements or data keys used by the original demo.
function translateDemo(script: string) {
  for (const [original, translated] of Object.entries(copy.radar)) {
    script = script.replaceAll("'" + original + "'", () => JSON.stringify(translated).replaceAll("<", "\\u003c"));
  }
  return script
    .replace('class="new">NEW<', 'class="new">新增<')
    .replace("Key points &middot; 关键要点", "关键要点")
    .replace("User pain points &middot; 用户痛点", "用户痛点")
    .replace("Topic ideas &middot; 可延展选题", "可延展选题")
    .replace("Top comment: &ldquo;", "热门评论 · &ldquo;")
    .replace("</b> views</span>", "</b> 次播放</span>")
    .replace("}/day</div>", "} 条/天</div>");
}

function attr(node: Element, name: string) {
  return node.attrs.find((item) => item.name === name);
}

function switcher(lang: Language) {
  const button = (code: Language, text: string) =>
    '<a href="?lang=' + code + '" lang="' + (code === "zh" ? "zh-CN" : "en") +
    '" hreflang="' + code + '" aria-label="' + (code === "zh" ? "中文" : "English") +
    '"' + (code === lang ? ' aria-current="true"' : '') + '>' + text + '</a>';
  return '<nav class="vl-lang" aria-label="' + (lang === "zh" ? "选择语言" : "Language") +
    '">' + button("zh", "中文") + button("en", "EN") + '</nav>';
}

function append(node: Element, markup: string) {
  for (const child of parseFragment(markup).childNodes) {
    child.parentNode = node;
    node.childNodes.push(child);
  }
}

// Resolve exact text nodes rather than relying on the order of projects or articles.
// Any newly published copy without a translation remains readable in English.
export function localizePortfolio(html: string, file: string, lang: Language) {
  if (!Object.hasOwn(descriptions, file)) return html;
  const tree = parse(html);
  const zh = lang === "zh";
  function visit(node: Node, parent?: Element) {
    if (node.nodeName === "#text" && "value" in node && zh) {
      const key = node.value.trim().replace(/\s+/g, " ");
      if (key === "." && parent?.tagName !== "span") {
        node.value = "。";
      } else if (texts.has(key)) {
        node.value = texts.get(key)!;
      }
      return;
    }
    if (!("tagName" in node)) return;
    const tag = node.tagName;
    if (tag === "script") {
      if (zh && file === "kol-radar.html") {
        for (const child of node.childNodes) {
          if ("value" in child && child.nodeName === "#text") child.value = translateDemo(child.value);
        }
      }
      return;
    }
    if (["style", "svg", "template", "code", "pre"].includes(tag)) return;
    const classes = attr(node, "class")?.value.split(/\s+/) ?? [];
    if (tag === "html") {
      const current = attr(node, "lang");
      if (current) current.value = zh ? "zh-CN" : "en";
      else node.attrs.push({ name:"lang", value: zh ? "zh-CN" : "en" });
    }
    if (tag === "meta" && zh) {
      const name = attr(node, "name")?.value ?? attr(node, "property")?.value;
      const content = attr(node, "content");
      if (content && (name === "description" || name === "og:description")) content.value = descriptions[file];
      if (content && name === "og:title") content.value = texts.get(content.value) ?? content.value;
      if (content && name === "og:url") content.value += "?lang=zh";
    }
    for (const a of node.attrs) {
      if (zh && ["title", "alt", "aria-label"].includes(a.name)) {
        a.value = labels.get(a.value) ?? a.value;
      }
      if (a.name === "href" && /^\/valerio-original\/(index|writings|kol-radar)\.html$/.test(a.value)) {
        a.value += "?lang=" + lang;
      }
      if (a.name === "onclick" && a.value === "window.location.href='kol-radar.html'") {
        // Expose a real link for keyboard access and opening the demo in a new tab.
        node.nodeName = node.tagName = "a";
        a.name = "href";
        a.value = "/valerio-original/kol-radar.html?lang=" + lang;
      }
    }
    for (const child of node.childNodes) visit(child, node);
    if (tag === "head") append(node, "<style>" + languageStyle + "</style>");
    if (classes.includes("topin")) append(node, switcher(lang));
    if (tag === "body") append(node, "<script>" + positionScript + "</script>");
  }
  for (const node of tree.childNodes) visit(node);
  return serialize(tree);
}
