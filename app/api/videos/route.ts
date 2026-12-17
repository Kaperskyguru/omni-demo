import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { accountOf } from "@/lib/account";
import { distributeVideo, mode, ProfailyError } from "@/lib/profaily";
import { currentUser } from "@/lib/session";

export const maxDuration = 120;

/** Upload a video and distribute it: Omni receives the file, then hands it to Profaily and asks for it to go out. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in again." }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const title = String(form.get("title") ?? "").trim();
  const caption = String(form.get("caption") ?? "").trim();
  const channelIds = form.getAll("channel").map(String);
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a video first." }, { status: 422 });
  if (!title) return NextResponse.json({ error: "Give the video a title." }, { status: 422 });
  if (!channelIds.length) return NextResponse.json({ error: "Choose at least one channel." }, { status: 422 });
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const postId = await distributeVideo(await accountOf(user), { name: file.name || "video.mp4", type: file.type || "video/mp4", bytes }, { title, caption, channelIds });
    const id = crypto.randomUUID();
    // Omni keeps its own copy so it can show the video back to the person.
    fs.mkdirSync(path.join(process.cwd(), ".data", "uploads"), { recursive: true });
    fs.writeFileSync(path.join(process.cwd(), ".data", "uploads", `${id}.mp4`), bytes);
    db.saveVideo({ id, userId: user.id, postId, title, caption, filename: file.name, mode: mode(), createdAt: new Date().toISOString() });
    return NextResponse.json({ id });
  } catch (e) {
    const status = e instanceof ProfailyError ? (e.status >= 500 ? 502 : e.status) : 500;
    return NextResponse.json({ error: e instanceof ProfailyError ? e.message : "Something went wrong distributing that video." }, { status });
  }
}
