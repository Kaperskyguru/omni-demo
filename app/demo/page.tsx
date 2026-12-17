import Link from "next/link";
import { mode } from "@/lib/profaily";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** The operator's page. It is not linked from Omni: it shows which Profaily key the demo is using and resets it. */
export default async function Demo() {
  const user = await currentUser();
  const m = mode();
  const acc = user?.profaily[m];
  return (
    <main className="demo">
      <h1>Demo controls</h1>
      <p style={{ marginTop: 8, color: "var(--muted)" }}>For the person running the demo. Omni&rsquo;s own pages never show this.</p>
      <dl>
        <dt>Mode</dt><dd>{m === "live" ? "Live: real partner key, posts reach the connected accounts" : "Sandbox: posts are checked and shown as posted, never sent to a platform"}</dd>
        <dt>Profaily API</dt><dd>{process.env.PROFAILY_API ?? "http://localhost:9000/public/v1"}</dd>
        <dt>Signed in as</dt><dd>{user ? `${user.name} (${user.email})` : "Nobody"}</dd>
        <dt>Profaily customer</dt><dd>{acc?.customerId ?? "None yet"}</dd>
        <dt>Profaily brand</dt><dd>{acc?.brandId ?? "None yet"}</dd>
      </dl>
      <p style={{ color: "var(--muted)", fontSize: 15 }}>Switch the mode by setting DEMO_MODE to <b>sandbox</b> or <b>live</b> in .env.local and restarting Omni.</p>
      <div className="actions" style={{ marginTop: 28 }}>
        {user ? (
          <form method="post" action="/api/demo/reset">
            <button className="btn danger" type="submit">Reset the demo</button>
          </form>
        ) : null}
        <Link href="/" className="btn ghost">Back to Omni</Link>
      </div>
      {user ? <p style={{ marginTop: 14, color: "var(--faint)", fontSize: 14 }}>Reset deletes this person at Omni and at Profaily, with their channels, files and videos. If it was the demo login (ada@omni.test), it comes back clean.</p> : null}
    </main>
  );
}
