import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { deleteCustomer, ORIGIN } from "@/lib/profaily";
import { clearSession, currentUser } from "@/lib/session";
import { DEMO_EMAIL, provisionDemoUser } from "@/lib/demo";

/** Demo control: delete this person at Omni and at Profaily (channels, files, videos), so the demo can start again. */
export async function POST() {
  const user = await currentUser();
  if (user) {
    for (const m of ["sandbox", "live"] as const) {
      const a = user.profaily[m];
      if (!a) continue;
      try { await deleteCustomer(a.customerId, m); } catch { /* the key for that mode may be missing, or the customer already gone */ }
    }
    await db.deleteUser(user.id);
    // The demo login comes back, so the next person can log straight in.
    if (user.email === DEMO_EMAIL) await provisionDemoUser();
  }
  await clearSession();
  return NextResponse.redirect(`${ORIGIN()}/`, 303);
}
