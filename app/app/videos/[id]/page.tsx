import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { VideoStatus } from "./status";

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await currentUser())!;
  const video = await db.video(id);
  if (!video || video.userId !== user.id) notFound();
  return <VideoStatus id={video.id} title={video.title} caption={video.caption} />;
}
