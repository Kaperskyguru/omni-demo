import Link from "next/link";
import { Mark } from "@/components/Mark";
import { PlatformIcon } from "@/components/PlatformIcon";

const ROWS = [
  { t: "Behind the scenes: launch week", s: "Posted to 4 channels", c: "" },
  { t: "Three habits that grew our channel", s: "Posted to 3 channels", c: "b" },
  { t: "How we plan a month of videos in an hour", s: "Posted to 4 channels", c: "c" },
];

export default function Home() {
  return (
    <>
      <header className="top">
        <Mark />
        <nav>
          <Link href="/login">Log in</Link>
          <Link href="/signup" className="btn small">Get started</Link>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div>
            <h1>Make video. Send it everywhere.</h1>
            <p className="lede">Omni is where your team makes short video. Connect your channels once, then send each video to all of them in a click.</p>
            <div className="cta">
              <Link href="/signup" className="btn accent">Get started free</Link>
              <Link href="/login" className="btn ghost">Log in</Link>
            </div>
            <p className="fine">TikTok, Instagram, YouTube and Facebook.</p>
          </div>
          <div className="mock" aria-hidden>
            <div className="mock-bar"><i /><i /><i /></div>
            {ROWS.map((r) => (
              <div className="mock-row" key={r.t}>
                <span className={`mock-thumb ${r.c}`} />
                <div><b>{r.t}</b><small>{r.s}</small></div>
                <span className="chips">
                  {(["tiktok", "instagram", "youtube", "facebook"] as const).slice(0, r.c === "b" ? 3 : 4).map((p) => <span key={p}><PlatformIcon platform={p} size={16} /></span>)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>From a finished video to every feed, in three steps</h2>
          <div className="three">
            <div><span className="n">1</span><h3>Make your account</h3><p>Sign up with your email. Your workspace is ready in seconds.</p></div>
            <div><span className="n">2</span><h3>Connect your socials</h3><p>Sign in to each channel once, on the channel&rsquo;s own page. Omni never sees your password.</p></div>
            <div><span className="n">3</span><h3>Send your video</h3><p>Upload it, write one caption, choose channels and send. Watch it land on each one.</p></div>
          </div>
        </section>

        <section className="band">
          <div>
            <h2>Your next video, on every channel today.</h2>
            <Link href="/signup" className="btn">Get started free</Link>
          </div>
        </section>
      </main>

      <footer className="foot"><span>© 2026 Omni</span><span><Link href="/login">Log in</Link></span></footer>
    </>
  );
}
