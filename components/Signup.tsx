import WaitlistForm from "./WaitlistForm";

export default function Signup({ heading, text, source }: { heading: string; text: string; source: string }) {
  return (
    <section className="signup">
      <div className="wrap narrow center">
        <h2>{heading}</h2>
        <p className="muted">{text}</p>
        <WaitlistForm source={source} />
      </div>
    </section>
  );
}
