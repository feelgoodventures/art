import type { Metadata } from "next";
import TryOnWall from "@/components/try/TryOnWall";
import "./try.css";

export const metadata: Metadata = {
  title: "Try Paintings on Your Wall",
  description:
    "Swipe through original paintings and see each one on your own wall at its real size, right from your phone's browser. Build a gallery wall too.",
  alternates: { canonical: "/try" },
};

export default function TryPage() {
  return (
    <section className="tw-page">
      <div className="wrap narrow">
        <span className="eyebrow">Try it on your wall</span>
        <h1 className="tw-h1">See it on your wall, at real size.</h1>
        <p className="muted tw-lead">
          Swipe right to save, left to skip. Tap <strong>See it on my wall</strong> and point your phone at the wall.
        </p>
        <TryOnWall />
      </div>
    </section>
  );
}
