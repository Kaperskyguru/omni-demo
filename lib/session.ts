import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db, type User } from "./db";

const SECRET = () => process.env.OMNI_SESSION_SECRET ?? "omni-demo-secret-not-for-production";
const sign = (v: string) => crypto.createHmac("sha256", SECRET()).update(v).digest("hex");
export const COOKIE = "omni_session";

export const hashPassword = (password: string, salt = crypto.randomBytes(16).toString("hex")) => ({ salt, hash: crypto.scryptSync(password, salt, 32).toString("hex") });
export const checkPassword = (u: User, password: string) => {
  const a = Buffer.from(crypto.scryptSync(password, u.salt, 32).toString("hex"));
  const b = Buffer.from(u.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export const sessionValue = (userId: string) => `${userId}.${sign(userId)}`;
export const setSession = async (userId: string) => {
  (await cookies()).set(COOKIE, sessionValue(userId), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
};
export const clearSession = async () => { (await cookies()).delete(COOKIE); };

export const currentUser = async (): Promise<User | null> => {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig || sign(id) !== sig) return null;
  return db.userById(id);
};
