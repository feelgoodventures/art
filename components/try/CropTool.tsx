"use client";

import { useEffect, useRef, useState } from "react";
import type { Crop, WallListing } from "@/lib/try/types";
import { guessQuad, loadImage, proxied } from "@/lib/try/image";

// "Fix the crop": the seller's photo over the live camera, with 4 corner handles to drag onto
// the painting's corners. Works on photos taken at a slight angle (the cut-out is straightened).

type Pt = [number, number];
const LABELS = ["top left", "top right", "bottom right", "bottom left"];

type Props = {
  listing: WallListing;
  /** Real shape of the chosen size (width / height), for the first guess. */
  aspect: number;
  start?: Crop;
  onDone: (crop: Crop) => void;
  onClose: () => void;
};

export default function CropTool({ listing, aspect, start, onDone, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState(start?.photo ?? 0);
  const [quad, setQuad] = useState<Pt[] | null>(start ? (start.quad as Pt[]) : null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  // Live camera behind the photo (just a backdrop; nothing is recorded or sent anywhere).
  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        if (stopped) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        if (video.current) { video.current.srcObject = s; video.current.play().catch(() => {}); }
      })
      .catch(() => { /* no camera / not allowed: a plain dark backdrop is fine */ });
    return () => { stopped = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  // Load the chosen photo; first guess at the corners when there's no crop yet.
  useEffect(() => {
    let live = true;
    setImg(null);
    loadImage(listing.images[photo])
      .then((i) => {
        if (!live) return;
        setImg(i);
        setQuad((q) => (q && start && start.photo === photo ? q : guessQuad(i, aspect)));
      })
      .catch(() => {});
    return () => { live = false; };
  }, [listing, photo]);

  const toLocal = (e: React.PointerEvent): Pt | null => {
    const el = stage.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };

  const onMove = (e: React.PointerEvent) => {
    if (dragging == null || !quad) return;
    const p = toLocal(e);
    if (!p) return;
    setQuad(quad.map((q, i) => (i === dragging ? p : q)));
  };

  const ratio = img ? img.naturalWidth / img.naturalHeight : 1;

  return (
    <div className="tw-crop" role="dialog" aria-modal="true" aria-label="Fix the crop">
      <video ref={video} className="tw-crop-cam" playsInline muted autoPlay />
      <div className="tw-crop-dim" />
      <div className="tw-crop-top">
        <button className="tw-x light" onClick={onClose} aria-label="Cancel">✕</button>
        <span>Drag the 4 dots onto the painting&apos;s corners</span>
      </div>

      <div className="tw-crop-area">
        {img && quad ? (
          <div
            ref={stage}
            className="tw-crop-stage"
            style={{ aspectRatio: String(ratio), width: `min(100%, ${(62 * ratio).toFixed(2)}vh)` }}
            onPointerMove={onMove}
            onPointerUp={() => setDragging(null)}
            onPointerCancel={() => setDragging(null)}
          >
            <img src={proxied(listing.images[photo])} alt="" draggable={false} />
            <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
              <polygon points={quad.map((p) => p.join(",")).join(" ")} />
            </svg>
            {quad.map((p, i) => (
              <button
                key={i}
                className="tw-handle"
                style={{ left: `${p[0] * 100}%`, top: `${p[1] * 100}%` }}
                aria-label={`Move the ${LABELS[i]} corner`}
                onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setDragging(i); }}
                onPointerMove={onMove}
                onPointerUp={() => setDragging(null)}
              />
            ))}
          </div>
        ) : (
          <p className="tw-center light">Loading the photo…</p>
        )}
      </div>

      {listing.images.length > 1 && (
        <div className="tw-thumbs" aria-label="Pick the photo that shows the painting best">
          {listing.images.map((u, i) => (
            <button key={u} className={i === photo ? "on" : ""} onClick={() => { setQuad(null); setPhoto(i); }} aria-label={`Photo ${i + 1}`}>
              <img src={u} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <div className="tw-crop-actions">
        <button className="tw-btn ghost light" onClick={() => img && setQuad(guessQuad(img, aspect))}>Reset</button>
        <button className="tw-btn gold" disabled={!quad} onClick={() => quad && onDone({ photo, quad })}>Done</button>
      </div>
    </div>
  );
}
