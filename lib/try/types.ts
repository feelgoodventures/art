/** One size a seller offers, in inches (as the seller wrote it: width × height). */
export type WallSize = { label: string; w: number; h: number };

/** A painting in the "Try on your wall" feed. */
export type WallListing = {
  id: number;
  title: string;
  url: string;
  shop: string;
  /** US dollars (converted when the shop uses another currency). null = unknown. */
  price: number | null;
  /** Up to 6 photos, seller's order (the painting is usually first). */
  images: string[];
  sizes: WallSize[];
};

/** Where the painting is in one of its photos: 4 corners (top-left, top-right, bottom-right,
 *  bottom-left), each 0…1 across / down the photo. */
export type Crop = { photo: number; quad: [number, number][] };

/** A painting kept on the gallery wall. x / y = its center, in inches (y up).
 *  aspect = the painting's shape (width / height), so its size is turned the right way. */
export type GalleryPiece = { listing: WallListing; sizeIndex: number; aspect: number; x: number; y: number };

/** Space between paintings on a gallery wall (inches). */
export const GALLERY_GAP = 2.75;

/** The size closest to 36×48 (the "large painting" most people picture). */
export function defaultSizeIndex(sizes: WallSize[]): number {
  if (!sizes.length) return 0;
  let best = 0;
  let bestDiff = Infinity;
  sizes.forEach((s, i) => {
    const d = Math.abs(s.w * s.h - 36 * 48);
    if (d < bestDiff) { bestDiff = d; best = i; }
  });
  return best;
}

/** Real size in inches, turned to match the painting's shape (sellers write "24x36" both ways). */
export function oriented(size: WallSize, aspect: number): { w: number; h: number } {
  const landscape = aspect > 1;
  const w = size.w, h = size.h;
  return (w > h) === landscape || w === h ? { w, h } : { w: h, h: w };
}

export function money(n: number | null): string {
  if (n == null) return "";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}
