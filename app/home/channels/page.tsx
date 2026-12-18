import { redirect } from "next/navigation";
import Link from "next/link";
import { PlatformIcon, PLATFORM_NAME } from "@/components/PlatformIcon";
import { accountOf } from "@/lib/account";
import { listChannels, type Channel } from "@/lib/profaily";
import { currentUser } from "@/lib/session";

export default async function Channels({ searchParams }: { searchParams: Promise<{ status?: string; error?: string }> }) {
  const { status, error } = await searchParams;
  const user = await currentUser();
  if (!user) redirect("/login");
  let channels: Channel[] = [];
  let problem = error ?? "";
  try { channels = await listChannels(await accountOf(user)); } catch (e) { problem = problem || (e instanceof Error ? e.message : "Could not load your channels."); }

  return (
    <>
      <div className="head">
        <div>
          <h1>Channels</h1>
          <p>The accounts Omni can send your videos to.</p>
        </div>
        <Link href="/api/connect" className="btn accent">{channels.length ? "Connect more" : "Connect socials"}</Link>
      </div>

      {status === "connected" ? <p className="notice good" role="status">Your channels are connected.</p> : null}
      {status === "partial" ? <p className="notice" role="status">Some channels were connected. You can add the rest any time.</p> : null}
      {status === "cancelled" ? <p className="notice" role="status">Nothing was connected. You can try again any time.</p> : null}
      {problem ? <p className="error" role="alert">{problem}</p> : null}

      {channels.length ? (
        <div className="card list">
          {channels.map((c) => (
            <div className="row" key={c.channel_id}>
              <span className="ic"><PlatformIcon platform={c.platform} size={26} /></span>
              <div><b>{c.display_name ?? PLATFORM_NAME[c.platform]}</b><small>{PLATFORM_NAME[c.platform]}{c.handle ? ` · ${c.handle}` : ""}</small></div>
              {c.needs_reconnect ? (
                <Link href={`/api/connect?reconnect=${c.channel_id}`} className="btn small">Reconnect</Link>
              ) : (
                <span className="pill good">Connected</span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty">
          <h3>No channels yet</h3>
          <p>Connect your socials once, and every video you make can go to them.</p>
          <Link href="/api/connect" className="btn accent">Connect socials</Link>
        </div>
      )}
    </>
  );
}
