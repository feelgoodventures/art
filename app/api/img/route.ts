import { NextRequest } from "next/server";

// Passes Etsy's painting photos through this site, so the "Try on your wall" page is allowed
// to read their pixels (to crop them and hang them in AR). Only Etsy's photo server is allowed.

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u") || "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("bad url", { status: 400 });
  }
  if (target.protocol !== "https:" || target.hostname !== "i.etsystatic.com") {
    return new Response("not allowed", { status: 403 });
  }
  try {
    const r = await fetch(target, { cache: "no-store" });
    if (!r.ok || !r.body) return new Response("not found", { status: 404 });
    return new Response(r.body, {
      headers: {
        "content-type": r.headers.get("content-type") || "image/jpeg",
        "cache-control": "public, max-age=86400, s-maxage=604800, immutable",
      },
    });
  } catch {
    return new Response("unavailable", { status: 502 });
  }
}
