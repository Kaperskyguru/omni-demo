import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { accountOf } from "@/lib/account";
import { listChannels, type Channel } from "@/lib/profaily";
import { currentUser } from "@/lib/session";

export default async function Home() {
  const user = await currentUser();
  if (!user) redirect("/login");
  let channels: Channel[] = [];
  let problem = "";
  try { channels = await listChannels(await accountOf(user)); } catch (e) { problem = e instanceof Error ? e.message : "Could not load your channels."; }
  const videos = await db.videosOf(user.id);
  const connected = channels.length > 0;
  const first = user.name.split(" ")[0];

  return (
    <>
      <div className="head">
        <div>
          <h1>Welcome, {first}</h1>
          <p>Three steps to your first video on every channel.</p>
        </div>
      </div>
      {problem ? <p className="error" role="alert">{problem}</p> : null}

      <div className="steps">
        <div className="card step done">
          <span className="dot">✓</span>
          <div><h3>Create your workspace</h3><p>Your Omni workspace is ready.</p></div>
        </div>
        <div className={`card step${connected ? " done" : ""}`}>
          <span className="dot">{connected ? "✓" : "2"}</span>
          <div><h3>Connect your socials</h3><p>{connected ? `${channels.length} channel${channels.length === 1 ? "" : "s"} connected.` : "Sign in to TikTok, Instagram, YouTube or Facebook, once."}</p></div>
          <Link href={connected ? "/home/channels" : "/api/connect"} className={`btn small ${connected ? "ghost" : "accent"}`}>{connected ? "Manage" : "Connect socials"}</Link>
        </div>
        <div className={`card step${videos.length ? " done" : ""}`}>
          <span className="dot">{videos.length ? "✓" : "3"}</span>
          <div><h3>Send your first video</h3><p>{videos.length ? `${videos.length} video${videos.length === 1 ? "" : "s"} sent.` : "Upload a video and send it to your channels."}</p></div>
          <Link href="/home/videos/new" className={`btn small ${videos.length ? "ghost" : "accent"}${connected ? "" : " off"}`}>{videos.length ? "New video" : "Send a video"}</Link>
        </div>
      </div>

      {videos.length ? (
        <>
          <h2 style={{ fontSize: 22, margin: "40px 0 14px" }}>Recent videos</h2>
          <div className="card list">
            {videos.slice(0, 5).map((v) => (
              <Link key={v.id} href={`/home/videos/${v.id}`} className="row" style={{ gridTemplateColumns: "1fr auto" }}>
                <div><b>{v.title}</b><small>{new Date(v.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</small></div>
                <span className="pill">View</span>
              </Link>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
