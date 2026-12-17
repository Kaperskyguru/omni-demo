import { db, type User, type Account } from "./db";
import { ensureAccount, mode } from "./profaily";

/** The Profaily account of this Omni user for the current mode, created on first use. */
export const accountOf = async (u: User): Promise<Account> => {
  const m = mode();
  const made = await ensureAccount(u.id, u.name, u.profaily[m]);
  if (!u.profaily[m]) {
    u.profaily = { ...u.profaily, [m]: made };
    await db.saveUser(u);
  }
  return made;
};
