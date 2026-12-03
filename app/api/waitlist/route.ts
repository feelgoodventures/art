import { NextResponse } from "next/server";

const EMAIL = /^[^\s@=+\-][^\s@]*@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let body: { email?: unknown; source?: unknown; company?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Honeypot: real visitors never fill this hidden field.
  if (body.company) return NextResponse.json({ ok: true });

  const email = String(body.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  const target = process.env.WAITLIST_SCRIPT_URL;
  if (!target) return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });

  try {
    const res = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, source: String(body.source ?? "").slice(0, 50) }),
      redirect: "follow",
      cache: "no-store",
    });
    const text = await res.text();
    let saved = false;
    try {
      saved = JSON.parse(text).ok === true;
    } catch {
      /* Google returned an HTML error page */
    }
    if (!res.ok || !saved) throw new Error(`waitlist ${res.status}: ${text.slice(0, 200)}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[waitlist] save failed:", err);
    return NextResponse.json({ ok: false, error: "save_failed" }, { status: 502 });
  }
}
