import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db, uploadKey } from "@/lib/db";
import { accountOf } from "@/lib/account";
import { mode, ProfailyError, uploadVideo } from "@/lib/profaily";
import { MAX_BYTES } from "@/lib/limits";
import { currentUser } from "@/lib/session";
import { putBytes } from "@/lib/store";

/** Send a video, part one: Omni receives the file and hands it to Profaily. Preparing and distributing it follow, on the video's page. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in again." }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const title = String(form.get("title") ?? "").trim();
  const caption = String(form.get("caption") ?? "").trim();
  const channelIds = form.getAll("channel").map(String);
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a video first." }, { status: 422 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "This demo takes videos up to 5 MB. Use the sample video or a shorter clip." }, { status: 413 });
  if (!title) return NextResponse.json({ error: "Give the video a title." }, { status: 422 });
  if (!channelIds.length) return NextResponse.json({ error: "Choose at least one channel." }, { status: 422 });
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const mediaId = await uploadVideo(await accountOf(user), { name: file.name || "video.mp4", type: file.type || "video/mp4", bytes });
    const id = crypto.randomUUID();
    // Omni keeps its own copy so it can show the video back to the person.
    await putBytes(uploadKey(user.id, id), bytes);
    await db.saveVideo({ id, userId: user.id, title, caption, filename: file.name, mode: mode(), createdAt: new Date().toISOString(), mediaId, channelIds, state: "processing" });
    return NextResponse.json({ id });
  } catch (e) {
    const status = e instanceof ProfailyError ? (e.status >= 500 ? 502 : e.status) : 500;
    return NextResponse.json({ error: e instanceof ProfailyError ? e.message : "Something went wrong sending that video." }, { status });
  }
}
