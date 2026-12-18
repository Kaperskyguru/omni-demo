import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { VideoStatus } from "./status";

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/login");
  const video = await db.video(user.id, id);
  if (!video) notFound();
  return <VideoStatus id={video.id} title={video.title} caption={video.caption} />;
}
