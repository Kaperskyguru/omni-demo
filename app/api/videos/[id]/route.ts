import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { accountOf } from "@/lib/account";
import { createAndPublish, mediaState, postStatus, ProfailyError } from "@/lib/profaily";
import { currentUser } from "@/lib/session";

/**
 * Where this video is. Each call moves it one step on, so no request waits long (a hosted function has a short
 * limit): while the file is being prepared it asks Profaily; once ready it makes the post and distributes it;
 * after that it reads each channel's status straight from Profaily.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in again." }, { status: 401 });
  const { id } = await ctx.params;
  let video = await db.video(id);
  if (!video || video.userId !== user.id) return NextResponse.json({ error: "Not found." }, { status: 404 });
  try {
    const account = await accountOf(user);
    if (video.state === "processing") {
      const m = await mediaState(account, video.mediaId);
      if (m.status === "failed") {
        video = { ...video, state: "failed", error: m.reason ?? "That video could not be processed." };
        await db.saveVideo(video);
      } else if (m.status === "ready") {
        const postId = await createAndPublish(account, video.id, { mediaId: video.mediaId, title: video.title, caption: video.caption, channelIds: video.channelIds });
        video = { ...video, state: "distributing", postId };
        await db.saveVideo(video);
      }
    }
    if (video.state === "failed") return NextResponse.json({ video, phase: "failed", error: video.error });
    if (video.state === "processing" || !video.postId) return NextResponse.json({ video, phase: "processing" });
    return NextResponse.json({ video, phase: "distributing", status: await postStatus(account, video.postId) });
  } catch (e) {
    return NextResponse.json({ video, phase: video.state, error: e instanceof ProfailyError ? e.message : "Could not read the status." });
  }
}
