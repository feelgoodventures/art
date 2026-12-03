"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { styles } from "@/lib/styles";
import type { Crop, GalleryPiece, WallListing } from "@/lib/try/types";
import { defaultSizeIndex, money, oriented } from "@/lib/try/types";
import { canvasToJpeg, cutOut, guessQuad, loadImage, quadAspect } from "@/lib/try/image";
import { buildGlb } from "@/lib/try/glb";
import { arranged, bounds, freeSpot, nextSpot, pieceInches } from "@/lib/try/gallery";
import CropTool from "./CropTool";
import WallAR from "./WallAR";

// "Try on your wall": swipe through original paintings, see each one on your own wall at its
// real size, fix the crop if the seller's photo isn't just the painting, and build a gallery wall.
// Favorites and crops are kept only in this browser (nothing is saved on our side).

const SIZE_SEARCHES = ["36x48", "30x40", "40x40", "36x36", "24x36", "48x48"];
const GENERIC = new Set(["original", "painting", "paintings", "art", "wall", "canvas", "on", "the", "a", "an", "of", "and", "for", "with", "large", "small"]);
const FAV_KEY = "wallglamup.favorites.v1";
const CROP_KEY = "wallglamup.crops.v1";
const PRICES = [
  { label: "Any price", value: "" },
  { label: "$150+", value: "145" },
  { label: "$500+", value: "500" },
];

/** Words a painting's title or tags must have, shortened a little ("botanical" → "botani"). */
function mustWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC.has(w))
    .map((w) => (w.length > 6 ? w.slice(0, w.length - 3) : w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w))
    .slice(0, 4);
}

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeStore(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode / full: fine */ }
}

type Pic = { src: string; aspect: number; canvas: HTMLCanvasElement };

export default function TryOnWall() {
  // ---- search ----
  const [style, setStyle] = useState<string>(styles[0]?.slug ?? "");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState<string>(styles[0]?.keywords ?? "original abstract painting");
  const [minPrice, setMinPrice] = useState("145");

  // ---- feed ----
  const [feed, setFeed] = useState<WallListing[]>([]);
  const [index, setIndex] = useState(0);
  const [sizeIdx, setSizeIdx] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const gen = useRef(0);
  const busy = useRef(false);
  const q = useRef({ turn: 0, offsets: {} as Record<string, number>, finished: new Set<string>(), seen: new Set<number>(), emptyRuns: 0 });

  // ---- personal (this browser only) ----
  const [favorites, setFavorites] = useState<WallListing[]>([]);
  const [crops, setCrops] = useState<Record<number, Crop>>({});
  useEffect(() => {
    setFavorites(readStore<WallListing[]>(FAV_KEY, []));
    setCrops(readStore<Record<number, Crop>>(CROP_KEY, {}));
  }, []);

  // ---- pictures (cut-out paintings) ----
  const [pics, setPics] = useState<Record<string, Pic>>({});
  const picJobs = useRef(new Map<string, Promise<Pic | null>>());

  // ---- screens ----
  const [cropFor, setCropFor] = useState<WallListing | null>(null);
  const [ar, setAr] = useState<{ model: Blob; title: string; sizeText: string } | null>(null);
  const [showFavs, setShowFavs] = useState(false);
  const [working, setWorking] = useState<string | null>(null);

  // ---- gallery wall ----
  const [galleryOn, setGalleryOn] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const [pieces, setPieces] = useState<GalleryPiece[]>([]);
  const [selected, setSelected] = useState<number | null>(null);

  // ---- swipe ----
  const [dx, setDx] = useState(0);
  const [flying, setFlying] = useState<0 | 1 | -1>(0);
  const startX = useRef<number | null>(null);

  const current = feed[index] ?? null;
  const curSize = current ? (sizeIdx[current.id] ?? defaultSizeIndex(current.sizes)) : 0;

  // ---------- loading paintings ----------

  const queries = useMemo(() => [...SIZE_SEARCHES.map((s) => `${s} ${search}`), search], [search]);
  const must = useMemo(() => mustWords(search), [search]);

  const loadMore = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const myGen = gen.current;
    setLoading(true);
    try {
      for (let tries = 0; tries < 6; tries++) {
        const open = queries.filter((x) => !q.current.finished.has(x));
        if (!open.length) { setDone(true); break; }
        const query = open[q.current.turn++ % open.length];
        const offset = q.current.offsets[query] ?? 0;
        const params = new URLSearchParams({ keywords: query, offset: String(offset) });
        if (minPrice) params.set("min_price", minPrice);
        if (must.length) params.set("must", must.join(","));
        const r = await fetch(`/api/wallart?${params}`);
        if (myGen !== gen.current) return;
        if (r.status === 503) { setProblem("Coming soon: this page isn't switched on yet."); break; }
        if (!r.ok) { setProblem("Couldn't load paintings just now. Check your connection and try again."); break; }
        const data = (await r.json()) as { items: WallListing[]; more: boolean };
        q.current.offsets[query] = offset + 100;
        if (!data.more || offset + 100 >= 2000) q.current.finished.add(query);
        const fresh = data.items.filter((l) => !q.current.seen.has(l.id));
        fresh.forEach((l) => q.current.seen.add(l.id));
        if (fresh.length) {
          q.current.emptyRuns = 0;
          setProblem(null);
          setFeed((f) => [...f, ...fresh]);
          return;
        }
      }
      // Several pages in a row with nothing new: stop asking (the search has run dry).
      if (++q.current.emptyRuns >= 3) setDone(true);
    } catch {
      if (myGen === gen.current) setProblem("Couldn't load paintings just now. Check your connection and try again.");
    } finally {
      if (myGen === gen.current) { setLoading(false); busy.current = false; }
    }
  }, [queries, minPrice, must]);

  // New search → start over.
  useEffect(() => {
    gen.current++;
    busy.current = false;
    q.current = { turn: 0, offsets: {}, finished: new Set(), seen: new Set(), emptyRuns: 0 };
    setFeed([]);
    setIndex(0);
    setDone(false);
    setProblem(null);
    loadMore();
  }, [search, minPrice]);

  // Near the end → fetch the next page early.
  useEffect(() => {
    if (!done && !loading && feed.length && index >= feed.length - 5) loadMore();
  }, [index, feed.length, done, loading, loadMore]);

  // ---------- pictures ----------

  const picKey = (l: WallListing, si: number) => {
    const c = crops[l.id];
    const s = l.sizes[si];
    return `${l.id}|${c ? `${c.photo}:${c.quad.flat().map((v) => v.toFixed(3)).join(",")}` : "auto"}|${s ? `${s.w}x${s.h}` : ""}`;
  };

  const ensurePic = useCallback(
    (l: WallListing, si: number): Promise<Pic | null> => {
      const key = picKey(l, si);
      const job = picJobs.current.get(key);
      if (job) return job;
      const p = (async () => {
        try {
          const c = crops[l.id];
          const size = l.sizes[si];
          const sizeAspect = size ? size.w / size.h : null;
          const img = await loadImage(l.images[c?.photo ?? 0]);
          const quad = (c?.quad as [number, number][]) ?? guessQuad(img, sizeAspect);
          const shape = quadAspect(img, quad);
          // Cut to the real size's shape, turned to match the photo.
          const aspect = size ? (() => { const o = oriented(size, shape); return o.w / o.h; })() : shape;
          const canvas = cutOut(img, quad, aspect);
          const pic: Pic = { src: canvas.toDataURL("image/jpeg", 0.85), aspect, canvas };
          setPics((m) => ({ ...m, [key]: pic }));
          return pic;
        } catch {
          picJobs.current.delete(key);
          return null;
        }
      })();
      picJobs.current.set(key, p);
      return p;
    },
    [crops],
  );

  // Prepare this painting and the next one.
  useEffect(() => {
    if (!current) return;
    ensurePic(current, curSize);
    const next = feed[index + 1];
    if (next) ensurePic(next, sizeIdx[next.id] ?? defaultSizeIndex(next.sizes));
  }, [current, curSize, feed, index, sizeIdx, ensurePic]);

  const curPic = current ? pics[picKey(current, curSize)] : undefined;

  // ---------- actions ----------

  const isFav = (id: number) => favorites.some((f) => f.id === id);
  const addFav = (l: WallListing) => {
    if (isFav(l.id)) return;
    const next = [l, ...favorites].slice(0, 200);
    setFavorites(next);
    writeStore(FAV_KEY, next);
  };
  const removeFav = (id: number) => {
    const next = favorites.filter((f) => f.id !== id);
    setFavorites(next);
    writeStore(FAV_KEY, next);
  };

  const keepOnWall = async (l: WallListing, si: number) => {
    if (pieces.some((p) => p.listing.id === l.id)) return;
    const pic = await ensurePic(l, si);
    const aspect = pic?.aspect ?? 0.75;
    const base: GalleryPiece = { listing: l, sizeIndex: si, aspect, x: 0, y: 0 };
    const { w, h } = pieceInches(base);
    setPieces((ps) => {
      const spot = nextSpot(w, h, ps);
      return [...ps, { ...base, ...spot }];
    });
    setShowTip(false);
  };

  const go = (dir: 1 | -1) => {
    if (!current || flying) return;
    setFlying(dir);
    const l = current, si = curSize;
    if (dir === 1) {
      addFav(l);
      if (galleryOn) keepOnWall(l, si);
    }
    setTimeout(() => {
      setFlying(0);
      setDx(0);
      setIndex((i) => i + 1);
    }, 220);
  };

  const back = () => { if (index > 0) setIndex(index - 1); };

  const viewOnWall = async (l: WallListing, si: number) => {
    setWorking("Getting it ready…");
    try {
      const pic = await ensurePic(l, si);
      const size = l.sizes[si];
      if (!pic || !size) throw new Error();
      const o = oriented(size, pic.aspect);
      const jpeg = await (await canvasToJpeg(pic.canvas)).arrayBuffer();
      const model = buildGlb([{ jpeg, width: o.w * 0.0254, height: o.h * 0.0254 }]);
      setAr({ model, title: l.title, sizeText: `${o.w} × ${o.h} in` });
    } catch {
      setProblem("Sorry, that painting's photo didn't load. Try another one.");
    } finally {
      setWorking(null);
    }
  };

  const viewGallery = async () => {
    const b = bounds(pieces);
    if (!b) return;
    setWorking("Getting your gallery wall ready…");
    try {
      const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
      const parts = await Promise.all(
        pieces.map(async (p) => {
          const pic = await ensurePic(p.listing, p.sizeIndex);
          if (!pic) throw new Error();
          const { w, h } = pieceInches(p);
          const jpeg = await (await canvasToJpeg(pic.canvas, 0.82)).arrayBuffer();
          return { jpeg, width: w * 0.0254, height: h * 0.0254, x: (p.x - cx) * 0.0254, y: (p.y - cy) * 0.0254 };
        }),
      );
      setAr({ model: buildGlb(parts), title: "Your gallery wall", sizeText: `${Math.round(b.w)} × ${Math.round(b.h)} in overall` });
    } catch {
      setProblem("Sorry, one of the photos didn't load. Please try again.");
    } finally {
      setWorking(null);
    }
  };

  const saveCrop = (l: WallListing, c: Crop) => {
    const next = { ...crops, [l.id]: c };
    setCrops(next);
    writeStore(CROP_KEY, next);
    setCropFor(null);
    // Gallery pieces of this painting take the new shape.
    loadImage(l.images[c.photo]).then((img) => {
      const shape = quadAspect(img, c.quad as [number, number][]);
      setPieces((ps) => ps.map((p) => (p.listing.id === l.id ? { ...p, aspect: shape } : p)));
    }).catch(() => {});
  };

  const runSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const t = typed.trim();
    if (!t) return;
    setStyle("");
    setSearch(/\b(painting|art)\b/i.test(t) ? t : `${t} painting`);
  };

  // ---------- swipe gestures ----------

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    startX.current = e.clientX;
  };
  const onMoveCard = (e: React.PointerEvent) => { if (startX.current != null) setDx(e.clientX - startX.current); };
  const onUp = () => {
    if (startX.current == null) return;
    startX.current = null;
    if (dx > 90) go(1);
    else if (dx < -90) go(-1);
    else setDx(0);
  };

  // ---------- gallery wall view (flat, draggable) ----------

  const wallRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const [wallWidth, setWallWidth] = useState(320);
  useEffect(() => {
    const el = wallRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWallWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [galleryOn]);

  const view = useMemo(() => {
    const b = bounds(pieces);
    const pad = 12;
    const w = b ? b.w + pad * 2 : 96;
    const h = b ? b.h + pad * 2 : 60;
    const scale = Math.min(wallWidth / w, 260 / h);
    const ox = b ? (b.minX + b.maxX) / 2 : 0, oy = b ? (b.minY + b.maxY) / 2 : 0;
    return { scale, ox, oy, height: Math.max(140, h * scale) };
  }, [pieces, wallWidth]);

  const total = pieces.reduce((s, p) => s + (p.listing.price ?? 0), 0);
  const overall = bounds(pieces);
  const sel = pieces.find((p) => p.listing.id === selected) ?? null;

  const card = current && (
    <div
      className={`tw-card ${flying === 1 ? "fly-right" : flying === -1 ? "fly-left" : ""}`}
      style={!flying ? { transform: `translateX(${dx}px) rotate(${dx / 25}deg)` } : undefined}
      onPointerDown={onDown}
      onPointerMove={onMoveCard}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div className="tw-wall">
        <img
          className="tw-painting"
          src={curPic?.src ?? current.images[0]}
          alt={current.title}
          draggable={false}
          style={curPic ? { aspectRatio: String(curPic.aspect) } : undefined}
        />
        {dx > 40 && <span className="tw-stamp keep">{galleryOn ? "Hang it" : "Love"}</span>}
        {dx < -40 && <span className="tw-stamp skip">Skip</span>}
      </div>
    </div>
  );

  return (
    <div className="tw">
      <form className="tw-search" onSubmit={runSearch}>
        <input
          type="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Search: ocean, dog, abstract…"
          aria-label="Search paintings"
          enterKeyHint="search"
        />
        <select value={minPrice} onChange={(e) => setMinPrice(e.target.value)} aria-label="Price">
          {PRICES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      </form>
      <div className="tw-chips" role="list">
        {styles.map((s) => (
          <button
            key={s.slug}
            role="listitem"
            className={style === s.slug ? "on" : ""}
            onClick={() => { setStyle(s.slug); setTyped(""); setSearch(s.keywords); }}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="tw-stage">
        {card}
        {!current && (
          <div className="tw-empty">
            {problem ? <p>{problem}</p> : loading ? <p>Finding paintings…</p> : done ? <p>That&apos;s everything for this search. Try another style.</p> : <p>Finding paintings…</p>}
          </div>
        )}
      </div>

      {current && (
        <div className="tw-info">
          <div className="tw-title-row">
            <div>
              <h2 className="tw-title">{current.title}</h2>
              <p className="tw-muted">{current.shop}</p>
            </div>
            <strong className="tw-price">{money(current.price)}</strong>
          </div>
          {current.sizes.length > 0 && (
            <div className="tw-sizes" aria-label="Sizes">
              {current.sizes.map((s, i) => {
                const o = curPic ? oriented(s, curPic.aspect) : { w: s.w, h: s.h };
                return (
                  <button key={s.label + i} className={i === curSize ? "on" : ""} onClick={() => setSizeIdx((m) => ({ ...m, [current.id]: i }))}>
                    {o.w} × {o.h} in
                  </button>
                );
              })}
            </div>
          )}
          <div className="tw-actions">
            <button className="tw-round" onClick={back} disabled={index === 0} aria-label="Back">↺</button>
            <button className="tw-round" onClick={() => go(-1)} aria-label="Skip">✕</button>
            <button className={`tw-round heart ${isFav(current.id) ? "on" : ""}`} onClick={() => go(1)} aria-label={galleryOn ? "Hang on gallery wall" : "Favorite"}>♥</button>
          </div>
          <button className="tw-btn gold wide" onClick={() => viewOnWall(current, curSize)}>See it on my wall</button>
          <div className="tw-row">
            <button className="tw-btn ghost" onClick={() => setCropFor(current)}>Fix the crop</button>
            <a className="tw-btn" href={current.url} target="_blank" rel="noopener noreferrer">Buy on Etsy</a>
          </div>
        </div>
      )}

      <div className="tw-row tw-modes">
        <button
          className={`tw-pill ${galleryOn ? "on" : ""}`}
          onClick={() => { const on = !galleryOn; setGalleryOn(on); setShowTip(on && pieces.length === 0); if (!on) { setPieces([]); setSelected(null); } }}
        >
          ▦ Gallery wall: {galleryOn ? "On" : "Off"}
        </button>
        <button className="tw-pill" onClick={() => setShowFavs(true)}>♥ Favorites ({favorites.length})</button>
      </div>

      {galleryOn && showTip && (
        <div className="tw-tip">
          <strong>Hang multiple paintings!</strong>
          <ol>
            <li>Swipe right or ♥ to hang the next one beside it.</li>
            <li>Drag paintings on the wall below to move them. Swipe left to skip.</li>
            <li>Tap any 🖼️ to: delete, sizes, buy</li>
          </ol>
          <button className="tw-btn small" onClick={() => setShowTip(false)}>Got it</button>
        </div>
      )}

      {galleryOn && (
        <section className="tw-gallery" aria-label="Your gallery wall">
          <div
            className="tw-flatwall"
            ref={wallRef}
            style={{ height: view.height }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const ddx = (e.clientX - d.px) / view.scale, ddy = (e.clientY - d.py) / view.scale;
              if (Math.abs(ddx) + Math.abs(ddy) > 0.5) d.moved = true;
              setPieces((ps) => ps.map((p) => (p.listing.id === d.id ? { ...p, x: d.x + ddx, y: d.y - ddy } : p)));
            }}
            onPointerUp={() => {
              const d = drag.current;
              drag.current = null;
              if (!d) return;
              if (!d.moved) { setSelected((s) => (s === d.id ? null : d.id)); return; }
              // Dropped on top of another painting → slide to the nearest free spot.
              setPieces((ps) => {
                const me = ps.find((p) => p.listing.id === d.id);
                if (!me) return ps;
                const others = ps.filter((p) => p !== me);
                const { w, h } = pieceInches(me);
                const spot = freeSpot(me.x, me.y, w, h, others);
                return ps.map((p) => (p === me ? { ...p, ...spot } : p));
              });
            }}
          >
            {pieces.length === 0 && <p className="tw-center tw-muted">Swipe right to hang paintings here.</p>}
            {pieces.map((p) => {
              const { w, h } = pieceInches(p);
              const pic = pics[picKey(p.listing, p.sizeIndex)];
              return (
                <button
                  key={p.listing.id}
                  className={`tw-piece ${selected === p.listing.id ? "on" : ""}`}
                  style={{
                    width: w * view.scale,
                    height: h * view.scale,
                    left: wallWidth / 2 + (p.x - view.ox) * view.scale - (w * view.scale) / 2,
                    top: view.height / 2 - (p.y - view.oy) * view.scale - (h * view.scale) / 2,
                    backgroundImage: `url(${pic?.src ?? p.listing.images[0]})`,
                  }}
                  aria-label={`${p.listing.title}, ${w} × ${h} in`}
                  onPointerDown={(e) => {
                    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
                    drag.current = { id: p.listing.id, x: p.x, y: p.y, px: e.clientX, py: e.clientY, moved: false };
                  }}
                />
              );
            })}
          </div>

          {overall && (
            <p className="tw-muted tw-center small">
              {pieces.length} painting{pieces.length === 1 ? "" : "s"} · {Math.round(overall.w)} × {Math.round(overall.h)} in overall
              {total > 0 && <> · about {money(total)}</>}
            </p>
          )}

          {sel && (
            <div className="tw-selected">
              <div className="tw-title-row">
                <strong>{sel.listing.title}</strong>
                <span>{money(sel.listing.price)}</span>
              </div>
              <div className="tw-sizes">
                {sel.listing.sizes.map((s, i) => {
                  const o = oriented(s, sel.aspect);
                  return (
                    <button
                      key={s.label + i}
                      className={i === sel.sizeIndex ? "on" : ""}
                      onClick={() => setPieces((ps) => {
                        const others = ps.filter((p) => p.listing.id !== sel.listing.id);
                        return ps.map((p) => {
                          if (p.listing.id !== sel.listing.id) return p;
                          const np = { ...p, sizeIndex: i };
                          const { w, h } = pieceInches(np);
                          return { ...np, ...freeSpot(np.x, np.y, w, h, others) };
                        });
                      })}
                    >
                      {o.w} × {o.h} in
                    </button>
                  );
                })}
              </div>
              <div className="tw-row">
                <button className="tw-btn ghost" onClick={() => { setPieces((ps) => ps.filter((p) => p.listing.id !== sel.listing.id)); setSelected(null); }}>Remove</button>
                <a className="tw-btn" href={sel.listing.url} target="_blank" rel="noopener noreferrer">Buy on Etsy</a>
              </div>
            </div>
          )}

          {pieces.length > 0 && (
            <>
              <button className="tw-btn gold wide" onClick={viewGallery}>See the gallery wall on my wall</button>
              <div className="tw-row">
                <button className="tw-btn ghost" onClick={() => setPieces((ps) => arranged(ps))}>Arrange neatly</button>
                <button className="tw-btn ghost" onClick={() => { setPieces([]); setSelected(null); }}>Clear wall</button>
              </div>
            </>
          )}
        </section>
      )}

      <p className="tw-note">
        Paintings are sold by independent shops on Etsy. Favorites and crops stay on this phone only.{" "}
        Want it live in your room with swiping in the camera? <a href="/app">Get the app</a>.
      </p>

      {working && <div className="tw-toast" role="status">{working}</div>}

      {showFavs && (
        <div className="tw-sheet" role="dialog" aria-modal="true" aria-label="Favorites">
          <div className="tw-sheet-top">
            <strong>Favorites</strong>
            <button className="tw-x" onClick={() => setShowFavs(false)} aria-label="Close">✕</button>
          </div>
          {favorites.length === 0 && <p className="tw-muted tw-center">Swipe right on a painting to save it here.</p>}
          <ul className="tw-favs">
            {favorites.map((f) => {
              const si = defaultSizeIndex(f.sizes);
              return (
                <li key={f.id}>
                  <img src={f.images[0]} alt="" loading="lazy" />
                  <div>
                    <strong>{f.title}</strong>
                    <span className="tw-muted">{[f.sizes[si]?.label, money(f.price)].filter(Boolean).join(" · ")}</span>
                    <div className="tw-row small">
                      <button className="tw-link" onClick={() => { setShowFavs(false); viewOnWall(f, si); }}>See on wall</button>
                      <a className="tw-link" href={f.url} target="_blank" rel="noopener noreferrer">Buy</a>
                      <button className="tw-link" onClick={() => removeFav(f.id)}>Remove</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {cropFor && (
        <CropTool
          listing={cropFor}
          aspect={(() => {
            const s = cropFor.sizes[sizeIdx[cropFor.id] ?? defaultSizeIndex(cropFor.sizes)];
            return s ? s.w / s.h : 0.75;
          })()}
          start={crops[cropFor.id]}
          onDone={(c) => saveCrop(cropFor, c)}
          onClose={() => setCropFor(null)}
        />
      )}

      {ar && <WallAR model={ar.model} title={ar.title} sizeText={ar.sizeText} onClose={() => setAr(null)} />}
    </div>
  );
}
