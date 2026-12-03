"use client";

import { useEffect, useRef, useState } from "react";

// Shows a 3D preview of the painting(s) and the "Put it on my wall" button, which opens the
// phone's own AR camera (Apple's AR Quick Look on iPhone, WebXR in Chrome on Android) with the
// painting at its real size. Uses Google's free <model-viewer>, loaded only when needed.

const MODEL_VIEWER = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";

let loading: Promise<void> | null = null;
function loadModelViewer(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (customElements.get("model-viewer")) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = MODEL_VIEWER;
      s.onload = () => customElements.whenDefined("model-viewer").then(() => resolve());
      s.onerror = () => { loading = null; reject(new Error("AR viewer didn't load")); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

type Props = {
  /** The 3D file (from buildGlb). */
  model: Blob;
  title: string;
  /** e.g. "36 × 48 in" or "96 × 60 in overall". */
  sizeText: string;
  onClose: () => void;
};

export default function WallAR({ model, title, sizeText, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [arOK, setArOK] = useState(true);

  useEffect(() => {
    const url = URL.createObjectURL(model);
    let el: HTMLElement | null = null;
    let cancelled = false;
    loadModelViewer()
      .then(() => {
        if (cancelled || !box.current) return;
        el = document.createElement("model-viewer");
        el.setAttribute("src", url);
        el.setAttribute("alt", title);
        el.setAttribute("ar", "");
        el.setAttribute("ar-modes", "webxr quick-look");
        el.setAttribute("ar-placement", "wall");
        el.setAttribute("ar-scale", "fixed"); // real size: no pinching it bigger or smaller
        el.setAttribute("camera-controls", "");
        el.setAttribute("touch-action", "pan-y");
        el.setAttribute("shadow-intensity", "0.6");
        el.setAttribute("exposure", "1.05");
        el.className = "tw-mv";
        // The big gold button that opens the camera.
        const btn = document.createElement("button");
        btn.slot = "ar-button";
        btn.className = "tw-ar-btn";
        btn.textContent = "Put it on my wall";
        el.appendChild(btn);
        el.addEventListener("load", () => {
          setStatus("ready");
          const canAR = (el as unknown as { canActivateAR?: boolean }).canActivateAR;
          setArOK(canAR !== false);
        });
        el.addEventListener("error", () => setStatus("error"));
        box.current.appendChild(el);
      })
      .catch(() => setStatus("error"));
    return () => {
      cancelled = true;
      el?.remove();
      URL.revokeObjectURL(url);
    };
  }, [model, title]);

  return (
    <div className="tw-sheet" role="dialog" aria-modal="true" aria-label="See it on your wall">
      <div className="tw-sheet-top">
        <div>
          <strong>{title}</strong>
          <span className="tw-muted">{sizeText}</span>
        </div>
        <button className="tw-x" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <div className="tw-mv-box" ref={box}>
        {status === "loading" && <p className="tw-center tw-muted">Getting it ready…</p>}
        {status === "error" && <p className="tw-center">Sorry, the 3D view didn&apos;t load. Please try again.</p>}
      </div>
      <p className="tw-hint">
        {arOK
          ? "Tap the gold button, point your phone at the wall, and the painting appears at its real size. On iPhone, drag it onto the wall if it starts on the floor."
          : "This browser can't open the AR camera. Try Safari on iPhone or Chrome on Android."}
      </p>
    </div>
  );
}
