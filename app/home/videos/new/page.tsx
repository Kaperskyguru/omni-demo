import { redirect } from "next/navigation";
import Link from "next/link";
import { accountOf } from "@/lib/account";
import { listChannels, type Channel } from "@/lib/profaily";
import { currentUser } from "@/lib/session";
import { NewVideoForm } from "./form";

export default async function NewVideo() {
  const user = await currentUser();
  if (!user) redirect("/login");
  let channels: Channel[] = [];
  try { channels = (await listChannels(await accountOf(user))).filter((c) => !c.needs_reconnect); } catch { /* shown below as no channels */ }
  return (
    <>
      <div className="head">
        <div>
          <h1>New video</h1>
          <p>Upload a video, write a caption and choose where it goes.</p>
        </div>
      </div>
      {channels.length ? (
        <NewVideoForm channels={channels.map((c) => ({ id: c.channel_id, platform: c.platform, name: c.display_name ?? c.platform, handle: c.handle }))} />
      ) : (
        <div className="card empty">
          <h3>Connect a channel first</h3>
          <p>Omni needs at least one connected channel to send a video to.</p>
          <Link href="/api/connect" className="btn accent">Connect socials</Link>
        </div>
      )}
    </>
  );
}
