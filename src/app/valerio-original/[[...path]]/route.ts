import { NextRequest, NextResponse } from "next/server";
import { chooseLanguage, localizePortfolio } from "../localize";

export const dynamic = "force-dynamic";

const SOURCE_ORIGIN = "https://valerioli.vercel.app";

function sourceUrl(path: string[] | undefined) {
  const cleanPath = path?.join("/") ?? "";
  return `${SOURCE_ORIGIN}/${cleanPath}`;
}

function rewriteHtml(html: string) {
  return html
    .replaceAll("https://valerioli.vercel.app", "https://valerio.cvunicorn.com")
    .replaceAll("https://cvunicorn.vercel.app", "https://cvunicorn.com")
    .replace(/\b(src|poster)=["'](?!https?:|data:|mailto:|#|\/)([^"']+)["']/g, '$1="/valerio-original/$2"')
    .replace(/(?<!\.)\bhref=["'](?!https?:|mailto:|#|\/)([^"']+\.(?:html|jpg|jpeg|png|webp|gif|mp4))["']/g, 'href="/valerio-original/$1"');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> },
) {
  const { path } = await params;
  const upstream = await fetch(sourceUrl(path), {
    cache: "no-store",
    headers: {
      accept: "*/*",
      "user-agent": "CVUnicorn site mirror",
    },
  });

  if (!upstream.ok) {
    return new NextResponse("Not found", { status: upstream.status });
  }

  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";

  if (contentType.includes("text/html")) {
    const query = request.nextUrl.searchParams.get("lang");
    const lang = chooseLanguage(query, request.cookies.get("valerio_lang")?.value,
      request.headers.get("accept-language") ?? "");
    const route = path?.join("/") || "index.html";
    const file = route.endsWith(".html") ? route : route + ".html";
    const page = localizePortfolio(rewriteHtml(await upstream.text()), file, lang);
    const response = new NextResponse(page, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "content-language": lang === "zh" ? "zh-CN" : "en",
        "cache-control": "private, no-store",
        "vary": "Accept-Language, Cookie",
      },
    });
    if (query === "zh" || query === "en") {
      response.cookies.set("valerio_lang", lang, {
        path: "/", sameSite: "lax", maxAge: 365 * 24 * 60 * 60,
        httpOnly: true, secure: request.nextUrl.protocol === "https:",
      });
    }
    return response;
  }

  return new NextResponse(upstream.body, {
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=86400",
    },
  });
}
