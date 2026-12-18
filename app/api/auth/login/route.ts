import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkPassword, setSession } from "@/lib/session";
import { ORIGIN } from "@/lib/profaily";

export async function POST(req: Request) {
  const form = await req.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const u = await db.userByEmail(email);
  if (!u || !checkPassword(u, password)) return NextResponse.redirect(`${ORIGIN()}/login?error=${encodeURIComponent("Wrong email or password.")}`, 303);
  await setSession(u.id);
  return NextResponse.redirect(`${ORIGIN()}/home`, 303);
}
