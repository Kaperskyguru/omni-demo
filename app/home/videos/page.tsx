import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";

export default async function Videos() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const videos = await db.videosOf(user.id);
  return (
    <>
      <div className="head">
        <div>
          <h1>Videos</h1>
          <p>Everything you have sent from Omni.</p>
        </div>
        <Link href="/home/videos/new" className="btn accent">New video</Link>
      </div>
      {videos.length ? (
        <div className="card list">
          {videos.map((v) => (
            <Link key={v.id} href={`/home/videos/${v.id}`} className="row" style={{ gridTemplateColumns: "1fr auto" }}>
              <div><b>{v.title}</b><small>{v.filename} · {new Date(v.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</small></div>
              <span className="pill">View</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card empty">
          <h3>No videos yet</h3>
          <p>Upload a video to send it to your channels.</p>
          <Link href="/home/videos/new" className="btn accent">New video</Link>
        </div>
      )}
    </>
  );
}
