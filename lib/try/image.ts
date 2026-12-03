// Picture helpers for "Try on your wall": load a seller photo, find where the painting is,
// and cut it out straight (even when the photo was taken at a slight angle).

/** Seller photos go through our own address so the page is allowed to read their pixels. */
export function proxied(url: string): string {
  return `/api/img?u=${encodeURIComponent(url)}`;
}

const cache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  const key = proxied(url);
  let p = cache.get(key);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => { cache.delete(key); reject(new Error("photo didn't load")); };
      img.src = key;
    });
    cache.set(key, p);
  }
  return p;
}

type Pt = [number, number];

/** Plain strips around the painting (wall, mat, white backdrop) → the box inside them, 0…1. */
export function trimmedBox(img: HTMLImageElement): { x: number; y: number; w: number; h: number } {
  const n = 64;
  const c = document.createElement("canvas");
  c.width = n; c.height = n;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { x: 0, y: 0, w: 1, h: 1 };
  ctx.drawImage(img, 0, 0, n, n);
  const px = ctx.getImageData(0, 0, n, n).data;
  const rgb = (r: number, col: number): [number, number, number] => {
    const i = (r * n + col) * 4;
    return [px[i] / 255, px[i + 1] / 255, px[i + 2] / 255];
  };
  const mean = (cells: Pt[]): [number, number, number] => {
    let a = 0, b = 0, d = 0;
    for (const [r, col] of cells) { const v = rgb(r, col); a += v[0]; b += v[1]; d += v[2]; }
    return [a / cells.length, b / cells.length, d / cells.length];
  };
  const plain = (cells: Pt[], ref: [number, number, number]) => {
    const l = cells.map(([r, col]) => { const v = rgb(r, col); return 0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]; });
    const m = l.reduce((s, v) => s + v, 0) / l.length;
    const sd = Math.sqrt(l.reduce((s, v) => s + (v - m) * (v - m), 0) / l.length);
    const mm = mean(cells);
    const close = Math.abs(mm[0] - ref[0]) + Math.abs(mm[1] - ref[1]) + Math.abs(mm[2] - ref[2]) < 0.15;
    return sd < 0.045 && close;
  };
  const maxCut = n / 4;
  const row = (r: number): Pt[] => Array.from({ length: n }, (_, k) => [r, k]);
  const col = (k: number): Pt[] => Array.from({ length: n }, (_, r) => [r, k]);
  const cut = (line: (i: number) => Pt[]) => {
    for (let start = 0; start <= 2; start++) {
      const first = line(start);
      if (!plain(first, mean(first))) continue;
      let k = start;
      let ref = mean(first);
      while (k < maxCut && plain(line(k), ref)) { ref = mean(line(k)); k++; }
      return k > start ? Math.min(maxCut, k + 1) : 0;
    }
    return 0;
  };
  const top = cut(row), bottom = cut((i) => row(n - 1 - i));
  const left = cut(col), right = cut((i) => col(n - 1 - i));
  return { x: left / n, y: top / n, w: (n - left - right) / n, h: (n - top - bottom) / n };
}

/** First guess at the painting's corners: plain borders trimmed, then the middle cut to the size's
 *  shape (aspect = width / height, in real units). */
export function guessQuad(img: HTMLImageElement, aspect: number | null): Pt[] {
  const b = trimmedBox(img);
  let { x, y, w, h } = b;
  if (aspect) {
    const W = img.naturalWidth, H = img.naturalHeight;
    const boxAspect = (w * W) / (h * H);
    // Turn the size to match the photo's shape before trimming.
    let a = aspect;
    if ((boxAspect > 1) !== (a > 1) && a !== 1) a = 1 / a;
    if (boxAspect > a) { const nw = (a * h * H) / W; x += (w - nw) / 2; w = nw; }
    else { const nh = (w * W) / (a * H); y += (h - nh) / 2; h = nh; }
  }
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
}

/** Width / height of the shape the 4 corners make, measured in the photo's pixels. */
export function quadAspect(img: HTMLImageElement, q: Pt[]): number {
  const W = img.naturalWidth, H = img.naturalHeight;
  const d = (a: Pt, b: Pt) => Math.hypot((a[0] - b[0]) * W, (a[1] - b[1]) * H);
  const w = (d(q[0], q[1]) + d(q[3], q[2])) / 2;
  const h = (d(q[0], q[3]) + d(q[1], q[2])) / 2;
  return h > 0 ? w / h : 1;
}

/** Solves A·x = b (8×8) by Gaussian elimination. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const v = M[c][c] || 1e-12;
    for (let k = c; k <= n; k++) M[c][k] /= v;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c];
      if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r) => r[n]);
}

/** The 3×3 map taking the unit square's corners (0,0)(1,0)(1,1)(0,1) to the quad's corners. */
export function squareToQuad(q: Pt[]): number[] {
  const src: Pt[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = q[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  const h = solve(A, b);
  return [...h, 1];
}

/** Cuts the painting out of the photo, straightened, as a canvas. The long side is at most `maxSide` px. */
export function cutOut(img: HTMLImageElement, quad: Pt[], aspect: number, maxSide = 1400): HTMLCanvasElement {
  const W = img.naturalWidth, H = img.naturalHeight;
  // Source pixels.
  const sc = document.createElement("canvas");
  sc.width = W; sc.height = H;
  const sctx = sc.getContext("2d", { willReadFrequently: true })!;
  sctx.drawImage(img, 0, 0);
  const src = sctx.getImageData(0, 0, W, H).data;

  // Output size: the painting's real shape, no bigger than the photo region it came from.
  const regionLong = Math.max(...quad.map((p) => p[0] * W)) - Math.min(...quad.map((p) => p[0] * W));
  const regionTall = Math.max(...quad.map((p) => p[1] * H)) - Math.min(...quad.map((p) => p[1] * H));
  const long = Math.min(maxSide, Math.max(regionLong, regionTall, 200));
  const outW = Math.round(aspect >= 1 ? long : long * aspect);
  const outH = Math.round(aspect >= 1 ? long / aspect : long);

  const m = squareToQuad(quad.map(([x, y]) => [x * W, y * H] as Pt));
  const out = document.createElement("canvas");
  out.width = outW; out.height = outH;
  const octx = out.getContext("2d")!;
  const dst = octx.createImageData(outW, outH);
  const d = dst.data;
  for (let j = 0; j < outH; j++) {
    const v = (j + 0.5) / outH;
    for (let i = 0; i < outW; i++) {
      const u = (i + 0.5) / outW;
      const z = m[6] * u + m[7] * v + m[8];
      let x = (m[0] * u + m[1] * v + m[2]) / z;
      let y = (m[3] * u + m[4] * v + m[5]) / z;
      x = Math.min(W - 1.001, Math.max(0, x - 0.5));
      y = Math.min(H - 1.001, Math.max(0, y - 0.5));
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
      const a = (y0 * W + x0) * 4, b = a + 4, c = a + W * 4, e = c + 4;
      const o = (j * outW + i) * 4;
      for (let k = 0; k < 3; k++) {
        const top = src[a + k] + (src[b + k] - src[a + k]) * fx;
        const bot = src[c + k] + (src[e + k] - src[c + k]) * fx;
        d[o + k] = top + (bot - top) * fy;
      }
      d[o + 3] = 255;
    }
  }
  octx.putImageData(dst, 0, 0);
  return out;
}

export function canvasToJpeg(c: HTMLCanvasElement, quality = 0.88): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("couldn't save picture"))), "image/jpeg", quality),
  );
}
