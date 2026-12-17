import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { accountOf } from "@/lib/account";
import { postStatus, ProfailyError } from "@/lib/profaily";
import { currentUser } from "@/lib/session";

/** Where this video is, channel by channel, straight from Profaily. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in again." }, { status: 401 });
  const { id } = await ctx.params;
  const video = db.video(id);
  if (!video || video.userId !== user.id) return NextResponse.json({ error: "Not found." }, { status: 404 });
  try {
    const status = await postStatus(await accountOf(user), video.postId);
    return NextResponse.json({ video, status });
  } catch (e) {
    return NextResponse.json({ video, error: e instanceof ProfailyError ? e.message : "Could not read the status." }, { status: 200 });
  }
}
