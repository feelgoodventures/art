import { GALLERY_GAP, GalleryPiece, oriented } from "./types";

/** Real size of a kept painting, in inches, turned to match its shape. */
export function pieceInches(p: GalleryPiece): { w: number; h: number } {
  const size = p.listing.sizes[p.sizeIndex] ?? p.listing.sizes[0] ?? { label: "", w: 24, h: 36 };
  return oriented(size, p.aspect);
}

export function rect(p: GalleryPiece) {
  const { w, h } = pieceInches(p);
  return { minX: p.x - w / 2, maxX: p.x + w / 2, minY: p.y - h / 2, maxY: p.y + h / 2, w, h };
}

function overlaps(cx: number, cy: number, w: number, h: number, other: GalleryPiece) {
  const r = rect(other);
  const g = GALLERY_GAP;
  return cx - w / 2 < r.maxX + g && cx + w / 2 > r.minX - g && cy - h / 2 < r.maxY + g && cy + h / 2 > r.minY - g;
}

/** The spot nearest to (x, y) where a w × h painting doesn't cover any kept one. */
export function freeSpot(x: number, y: number, w: number, h: number, pieces: GalleryPiece[]): { x: number; y: number } {
  if (!pieces.some((p) => overlaps(x, y, w, h, p))) return { x, y };
  const g = GALLERY_GAP;
  const cands: { x: number; y: number }[] = [];
  for (const p of pieces) {
    const r = rect(p);
    cands.push({ x: r.maxX + g + w / 2, y: p.y }, { x: r.minX - g - w / 2, y: p.y });
    cands.push({ x: p.x, y: r.maxY + g + h / 2 }, { x: p.x, y: r.minY - g - h / 2 });
    cands.push({ x: r.maxX + g + w / 2, y }, { x: r.minX - g - w / 2, y });
  }
  const free = cands.filter((c) => !pieces.some((p) => overlaps(c.x, c.y, w, h, p)));
  free.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  return free[0] ?? { x, y };
}

/** Where the next painting goes: right beside the last one. */
export function nextSpot(w: number, h: number, pieces: GalleryPiece[]): { x: number; y: number } {
  const last = pieces[pieces.length - 1];
  if (!last) return { x: 0, y: 0 };
  const r = rect(last);
  return freeSpot(r.maxX + GALLERY_GAP + w / 2, last.y, w, h, pieces);
}

/** Tidy layout: one row for up to 4 paintings, otherwise rows of 3, centered where they were. */
export function arranged(pieces: GalleryPiece[]): GalleryPiece[] {
  if (pieces.length < 2) return pieces;
  const g = GALLERY_GAP;
  const cx = pieces.reduce((s, p) => s + p.x, 0) / pieces.length;
  const cy = pieces.reduce((s, p) => s + p.y, 0) / pieces.length;
  const ordered = [...pieces].sort((a, b) => (b.y - a.y) || (a.x - b.x));
  const perRow = ordered.length <= 4 ? ordered.length : 3;
  const rows: GalleryPiece[][] = [];
  for (let i = 0; i < ordered.length; i += perRow) rows.push(ordered.slice(i, i + perRow));
  const rowH = rows.map((r) => Math.max(...r.map((p) => pieceInches(p).h)));
  const totalH = rowH.reduce((s, v) => s + v, 0) + g * (rows.length - 1);
  let top = cy + totalH / 2;
  const out: GalleryPiece[] = [];
  rows.forEach((row, i) => {
    const rowW = row.reduce((s, p) => s + pieceInches(p).w, 0) + g * (row.length - 1);
    let left = cx - rowW / 2;
    const yc = top - rowH[i] / 2;
    for (const p of row) {
      const w = pieceInches(p).w;
      out.push({ ...p, x: left + w / 2, y: yc });
      left += w + g;
    }
    top -= rowH[i] + g;
  });
  return out;
}

export function bounds(pieces: GalleryPiece[]) {
  if (!pieces.length) return null;
  const rs = pieces.map(rect);
  const minX = Math.min(...rs.map((r) => r.minX)), maxX = Math.max(...rs.map((r) => r.maxX));
  const minY = Math.min(...rs.map((r) => r.minY)), maxY = Math.max(...rs.map((r) => r.maxY));
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
}
