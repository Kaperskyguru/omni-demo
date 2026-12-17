import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { db } from "./db";
import { accountOf } from "./account";
import { mode } from "./profaily";
import { hashPassword } from "./session";

export const DEMO_EMAIL = "ada@omni.test";
export const DEMO_PASSWORD = "demo-password-1";

/** The demo login, so it always works after a reset. In Sandbox it also gets four test channels (local database only). */
export const provisionDemoUser = async (): Promise<void> => {
  if (await db.userByEmail(DEMO_EMAIL)) return;
  const user = { id: crypto.randomUUID(), email: DEMO_EMAIL, name: "Ada Okafor", ...hashPassword(DEMO_PASSWORD), createdAt: new Date().toISOString(), profaily: {} };
  await db.saveUser(user);
  try {
    const acc = await accountOf(user);
    if (mode() === "sandbox") await promisify(execFile)("scripts/seed-test-channels.sh", [acc.brandId]);
  } catch {
    await db.deleteUser(user.id);
  }
};
