"use client";

import { useState } from "react";

type State = "idle" | "sending" | "done" | "error";

export default function WaitlistForm({ source, dark = true }: { source: string; dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const company = (e.currentTarget.elements.namedItem("company") as HTMLInputElement | null)?.value;
    setState("sending");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, company }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setState("done");
        return;
      }
      setState("error");
      setMessage(
        data.error === "invalid_email"
          ? "Please enter a valid email address."
          : data.error === "not_configured"
            ? "The waitlist opens very soon. Please check back shortly."
            : "Something went wrong. Please try again.",
      );
    } catch {
      setState("error");
      setMessage("Something went wrong. Please try again.");
    }
  }

  if (state === "done") {
    return <p className={`waitlist-done${dark ? "" : " light"}`}>Thanks, you&apos;re on the list! We&apos;ll be in touch.</p>;
  }

  return (
    <form className={`waitlist-form${dark ? "" : " light"}`} onSubmit={submit} noValidate>
      <label htmlFor={`wl-${source}`} className="sr-only">
        Email address
      </label>
      <input
        id={`wl-${source}`}
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="Your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <button type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Joining…" : "Join the waitlist"}
      </button>
      {state === "error" && (
        <p className="waitlist-error" role="alert">
          {message}
        </p>
      )}
    </form>
  );
}
