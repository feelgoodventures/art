import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with WallGlamUp about partnerships, featured artists, press or anything else.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <section className="article">
      <div className="wrap narrow prose">
        <span className="eyebrow">Contact</span>
        <h1>Say hello</h1>
        <p>
          We would love to hear from you. Whether you are an artist who would like to be featured, a brand interested
          in working together, or a reader with a question about a piece you found here, drop us a line.
        </p>
        <div className="callout">
          Email us at <a href={`mailto:${site.email}`}>{site.email}</a>. We usually reply within two business days.
        </div>
        <h2>Artists and galleries</h2>
        <p>
          If you make original paintings and think your work would suit WallGlamUp, send us a link to your shop or
          portfolio and a few words about your process. We feature artists in our collections and Journal.
        </p>
        <h2>Partnerships and press</h2>
        <p>
          For collaborations, sponsored guides or media requests, email us with a short outline and we will get back
          to you.
        </p>
        <h2>Elsewhere</h2>
        <p>
          Follow along on{" "}
          <a href={site.instagram} target="_blank" rel="noopener noreferrer">
            Instagram @wallglamup
          </a>{" "}
          for new finds and styling ideas, or read our <Link href="/journal">Journal</Link>.
        </p>
      </div>
    </section>
  );
}
