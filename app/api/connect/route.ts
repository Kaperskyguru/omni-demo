import { NextResponse } from "next/server";
import { accountOf } from "@/lib/account";
import { connectLink, ORIGIN, ProfailyError } from "@/lib/profaily";
import { currentUser } from "@/lib/session";

/** "Connect socials": ask Profaily for a single-use link for this user, then send them to it. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(`${ORIGIN()}/login`, 303);
  const reconnect = new URL(req.url).searchParams.get("reconnect") ?? undefined;
  try {
    const url = await connectLink(await accountOf(user), reconnect);
    return NextResponse.redirect(url, 303);
  } catch (e) {
    const m = e instanceof ProfailyError ? e.message : "Could not start the connection.";
    return NextResponse.redirect(`${ORIGIN()}/home/channels?error=${encodeURIComponent(m)}`, 303);
  }
}
