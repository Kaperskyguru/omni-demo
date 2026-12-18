"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PlatformIcon, PLATFORM_NAME, type Platform } from "@/components/PlatformIcon";

type Dest = { destination_id: string; channel_id: string; platform: Platform; status: string; attempts: number; platform_post_id: string | null; permalink: string | null; failure_reason: string | null };
type Payload = { phase?: string; status?: { status: string; destinations: Dest[] }; error?: string };

const TERMINAL = new Set(["posted", "published", "failed"]);
const ok = (s: string) => s === "posted" || s === "published";
const label = (s: string) => (ok(s) ? "Posted" : ({ failed: "Failed", publishing: "Posting", queued: "Queued", scheduled: "Queued", pending: "Queued", retrying: "Retrying" } as Record<string, string>)[s] ?? "In progress");
const tone = (s: string) => (ok(s) ? "good" : s === "failed" ? "bad" : "busy");

export function VideoStatus({ id, title, caption }: { id: string; title: string; caption: string }) {
  const [data, setData] = useState<Payload>({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    let live = true;
    const tick = async () => {
      try {
        const res = await fetch(`/api/videos/${id}`, { cache: "no-store" });
        const json: Payload = await res.json();
        if (!live) return;
        setData(json);
        const dests = json.status?.destinations ?? [];
        if (json.phase === "failed") { setDone(true); return; }
        if (dests.length && dests.every((d) => TERMINAL.has(d.status))) { setDone(true); return; }
      } catch { /* try again */ }
      if (live) setTimeout(tick, 1500);
    };
    tick();
    return () => { live = false; };
  }, [id]);

  const dests = data.status?.destinations ?? [];
  const posted = dests.filter((d) => ok(d.status)).length;

  return (
    <>
      <div className="head">
        <div>
          <h1>{title}</h1>
          {caption ? <p style={{ whiteSpace: "pre-wrap" }}>{caption}</p> : null}
        </div>
        <Link href="/home/videos" className="btn ghost small">All videos</Link>
      </div>

      <div className="vid">
        <video src={`/api/videos/${id}/file`} controls muted playsInline preload="metadata" aria-label={title} />
        <div>
      <div aria-live="polite">
        {data.phase === "processing" || (!dests.length && !data.error && data.phase !== "failed") ? <p className="progress">{data.phase === "processing" ? "Preparing your video for every channel…" : "Sending to your channels…"}</p> : null}
        {done && posted === dests.length ? <p className="notice good" role="status">Done. It is live on {posted} channel{posted === 1 ? "" : "s"}.</p> : null}
        {done && posted !== dests.length ? <p className="notice" role="status">{posted} of {dests.length} channels posted. See below for the rest.</p> : null}
        {data.error ? <p className="error" role="alert">{data.error}</p> : null}
      </div>

      {dests.length ? (
        <div className="card list" style={{ marginTop: 16 }}>
          {dests.map((d) => (
            <div className="row" key={d.destination_id}>
              <span className="ic"><PlatformIcon platform={d.platform} size={26} /></span>
              <div>
                <b>{PLATFORM_NAME[d.platform] ?? d.platform}</b>
                <small>
                  {ok(d.status) ? (d.permalink ? <a href={d.permalink} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>View the post</a> : d.platform_post_id?.startsWith("sandbox_") ? "Posted in test mode" : "Posted") : null}
                  {d.status === "failed" ? d.failure_reason ?? "It could not be posted." : null}
                  {!TERMINAL.has(d.status) ? (d.attempts > 1 ? `Attempt ${d.attempts}` : "Working on it") : null}
                </small>
              </div>
              <span className={`pill ${tone(d.status)}`}>{label(d.status)}</span>
            </div>
          ))}
        </div>
      ) : null}
        </div>
      </div>
    </>
  );
}
