import fs from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";

/** The video Omni kept, with range requests so a browser can play and seek it. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  const { id } = await ctx.params;
  const video = db.video(id);
  if (!user || !video || video.userId !== user.id) return new Response("Not found", { status: 404 });
  const file = path.join(process.cwd(), ".data", "uploads", `${id}.mp4`);
  if (!fs.existsSync(file)) return new Response("Not found", { status: 404 });
  const buf = fs.readFileSync(file);
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") ?? "");
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), buf.length - 1) : buf.length - 1;
    return new Response(new Uint8Array(buf.subarray(start, end + 1)), { status: 206, headers: { "Content-Type": "video/mp4", "Content-Range": `bytes ${start}-${end}/${buf.length}`, "Accept-Ranges": "bytes", "Content-Length": String(end - start + 1) } });
  }
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": String(buf.length) } });
}
