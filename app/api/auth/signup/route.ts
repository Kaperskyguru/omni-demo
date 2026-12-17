import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { accountOf } from "@/lib/account";
import { hashPassword, setSession } from "@/lib/session";
import { ProfailyError, ORIGIN } from "@/lib/profaily";

export async function POST(req: Request) {
  const form = await req.formData();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const back = (error: string) => NextResponse.redirect(`${ORIGIN()}/signup?error=${encodeURIComponent(error)}`, 303);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return back("Enter your name, a valid email and a password of at least 8 characters.");
  if (await db.userByEmail(email)) return back("That email already has an Omni account. Log in instead.");

  const user = { id: crypto.randomUUID(), email, name, ...hashPassword(password), createdAt: new Date().toISOString(), profaily: {} };
  await db.saveUser(user);
  try {
    // The moment a person signs up to Omni, Omni creates their account at Profaily: one customer, one brand.
    await accountOf(user);
  } catch (e) {
    await db.deleteUser(user.id);
    return back(e instanceof ProfailyError ? `Omni could not set up your workspace: ${e.message}` : "Omni could not set up your workspace. Try again.");
  }
  await setSession(user.id);
  return NextResponse.redirect(`${ORIGIN()}/app`, 303);
}
