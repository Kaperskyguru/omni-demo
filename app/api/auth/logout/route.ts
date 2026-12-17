import { NextResponse } from "next/server";
import { clearSession } from "@/lib/session";
import { ORIGIN } from "@/lib/profaily";

export async function POST() {
  await clearSession();
  return NextResponse.redirect(`${ORIGIN()}/`, 303);
}
