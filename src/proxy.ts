import { NextResponse, type NextRequest } from "next/server";

const generatedSiteHosts: Record<string, { slug: string; style: string }> = {
  "valerio.cvunicorn.com": { slug: "valerio-li", style: "valerio" },
  "mayachen.cvunicorn.com": { slug: "maya-chen", style: "mercury" },
  "noahrivera.cvunicorn.com": { slug: "noah-rivera", style: "resend" },
  "ariokafor.cvunicorn.com": { slug: "ari-okafor", style: "active" },
};

const generatedSitePaths: Record<string, { slug: string; style: string }> = {
  "/valerio": { slug: "valerio-li", style: "valerio" },
  "/maya": { slug: "maya-chen", style: "mercury" },
  "/noah": { slug: "noah-rivera", style: "resend" },
  "/ari": { slug: "ari-okafor", style: "active" },
};

export function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.toLowerCase().split(":")[0] ?? "";
  const pathname = request.nextUrl.pathname;
  // The membrane host can reach only audited public assets and its dedicated sample gateway.
  if (host === "membrane.cvunicorn.com") {
    if (pathname.startsWith("/api/") && request.method === "POST" && /^\/api\/[a-z]+(?:\/[a-z]+)?$/.test(pathname)) {
      const route = request.nextUrl.clone();
      route.pathname = "/api/membrane/" + pathname.slice(5);
      return NextResponse.rewrite(route);
    }
    const assets = new Set(["/materials.webp","/showcase.js","/showcase.css","/mark.svg","/library.js","/portal.js","/i18n.js","/portal.css","/jszip.min.js","/pdf.min.mjs","/pdf.worker.min.mjs","/tesseract.min.js","/worker.min.js","/tesseract-core-lstm.wasm.js","/eng.traineddata.gz","/chi_sim.traineddata.gz"]);
    const url = request.nextUrl.clone();
    if (pathname === "/" || pathname === "/index.html") {
      url.pathname = "/membrane/workspace.html";
    } else if (assets.has(pathname)) {
      url.pathname = "/membrane" + pathname;
    } else {
      return new NextResponse("Not found", { status: 404 });
    }
    const response = NextResponse.rewrite(url);
    if (!/\.(?:gz|mjs)$/.test(pathname)) response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Content-Security-Policy", "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    return response;
  }
  // Dedicated, static entertainment H5. Keep the main product and portfolio hosts unchanged.
  if (host === "maths.cvunicorn.com") {
    return NextResponse.redirect(new URL(`https://adhd.questant.app${pathname}${request.nextUrl.search}`), 308);
  }
  if (host === "adhd.questant.app") {
    const assets = new Set(["/index.html", "/app.js", "/style.css", "/motion.css", "/logic.mjs", "/effects.mjs", "/template.config.mjs", "/entry.png", "/qr.png", "/questant-logo.png", "/en.mjs", "/Bangers-Regular.ttf", "/Bangers-OFL.txt"]);
    if (pathname !== "/" && !assets.has(pathname)) {
      return new NextResponse("Not found", { status: 404 });
    }
    const url = request.nextUrl.clone();
    url.pathname = `/coconut-h5${pathname === "/" ? "/index.html" : pathname}`;
    return NextResponse.rewrite(url);
  }
  const customSiteSlug = generatedSiteSlugFromHost(host);

  if (host === "valerio.cvunicorn.com" && !pathname.startsWith("/valerio-original")) {
    const url = request.nextUrl.clone();
    url.pathname = `/valerio-original${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  if (pathname === "/valerio") {
    const url = request.nextUrl.clone();
    url.pathname = "/valerio-original";
    return NextResponse.rewrite(url);
  }

  if (customSiteSlug && pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = `/site/${customSiteSlug}`;
    return NextResponse.rewrite(url);
  }

  const site =
    pathname === "/"
      ? generatedSiteHosts[host]
      : generatedSitePaths[pathname];

  if (!site) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/case-study-sites/${site.slug}`;
  url.searchParams.set("style", site.style);
  url.searchParams.set("lang", request.nextUrl.searchParams.get("lang") ?? "en");

  return NextResponse.rewrite(url);
}

function generatedSiteSlugFromHost(host: string): string | null {
  const suffix = ".cvunicorn.com";
  if (!host.endsWith(suffix)) return null;
  if (host === "cvunicorn.com" || host === "www.cvunicorn.com") return null;
  if (generatedSiteHosts[host]) return null;

  const slug = host.slice(0, -suffix.length);
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) return null;
  return slug;
}

export const config = {
  matcher: ["/:path*"],
};
