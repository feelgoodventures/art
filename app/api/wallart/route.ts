import { NextRequest, NextResponse } from "next/server";

// Paintings for "Try on your wall". Asks the WallGlamUp Cloudflare Worker (the same one the app
// uses), which reads each painting's sizes and keeps the Etsy key private. The Worker password
// (WALLGLAMUP_APP_TOKEN) stays on the server and never reaches the browser.

const NOT_PAINTING =
  /\b(prints?|printable|poster|giclee|giclée|reproduction|digital|download|instant|wall decal|sticker|svg|png|jpg|pdf|template)\b/i;

type WorkerListing = {
  listing_id: number;
  title: string;
  url: string;
  is_digital?: boolean;
  price?: { amount: number; divisor: number; currency_code: string };
  price_usd?: number | null;
  tags?: string[];
  sizes_in?: { label: string; w: number; h: number }[];
  shop?: { shop_name?: string } | null;
  images?: { rank?: number; url_fullxfull?: string; url_570xN?: string }[];
};

function decode(text: string) {
  return text
    .replace(/&#39;|&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function photo(img: { url_fullxfull?: string; url_570xN?: string }): string | null {
  const small = img.url_570xN;
  if (small && small.includes("il_570xN.")) return small.replace("il_570xN.", "il_1080xN.");
  return img.url_fullxfull || small || null;
}

export async function GET(req: NextRequest) {
  const worker = process.env.WALLGLAMUP_WORKER_URL;
  const token = process.env.WALLGLAMUP_APP_TOKEN;
  if (!worker || !token) {
    return NextResponse.json({ error: "not_configured", items: [], more: false }, { status: 503 });
  }

  const p = req.nextUrl.searchParams;
  const keywords = (p.get("keywords") || "original abstract painting").slice(0, 100);
  const offset = Math.max(0, Math.min(2000, Number(p.get("offset")) || 0));
  const minPrice = p.get("min_price");
  // Words each painting's title or tags must contain ("ocean" for "ocean painting").
  const must = (p.get("must") || "").toLowerCase().split(",").map((w) => w.trim()).filter(Boolean).slice(0, 5);

  const url = new URL(worker.replace(/\/$/, "") + "/wallart");
  url.searchParams.set("keywords", keywords);
  url.searchParams.set("limit", "100");
  url.searchParams.set("offset", String(offset));
  if (minPrice && !isNaN(+minPrice)) url.searchParams.set("min_price", String(+minPrice));

  try {
    const r = await fetch(url, { headers: { "x-app-token": token }, next: { revalidate: 60 * 60 * 6 } });
    if (!r.ok) return NextResponse.json({ error: "upstream", items: [], more: false }, { status: 502 });
    const data = (await r.json()) as { results?: WorkerListing[]; etsy_count?: number };

    const items = (data.results || [])
      .filter((l) => !l.is_digital && (l.sizes_in?.length ?? 0) > 0)
      .filter((l) => !NOT_PAINTING.test(decode(l.title || "")))
      .filter((l) => {
        if (!must.length) return true;
        const text = (decode(l.title || "") + " " + (l.tags || []).join(" ")).toLowerCase();
        return must.every((w) => text.includes(w));
      })
      .map((l) => {
        const usd =
          l.price?.currency_code === "USD" ? l.price.amount / l.price.divisor : typeof l.price_usd === "number" ? l.price_usd : null;
        const images = [...(l.images || [])]
          .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
          .map(photo)
          .filter((u): u is string => !!u)
          .slice(0, 6);
        return {
          id: l.listing_id,
          title: decode(l.title || "Untitled"),
          url: l.url,
          shop: l.shop?.shop_name || "Shop",
          price: usd,
          images,
          sizes: (l.sizes_in || []).map((s) => ({ label: s.label, w: s.w, h: s.h })),
        };
      })
      .filter((l) => l.images.length > 0);

    return NextResponse.json(
      { items, more: (data.etsy_count ?? 0) >= 100 },
      { headers: { "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch {
    return NextResponse.json({ error: "network", items: [], more: false }, { status: 502 });
  }
}
