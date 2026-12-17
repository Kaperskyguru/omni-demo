import fs from "node:fs";
import path from "node:path";

/** Omni's own data, in one JSON file. A real product would use a database; this is a demo. */
export type Account = { customerId: string; brandId: string };
export type User = {
  id: string;
  email: string;
  name: string;
  salt: string;
  hash: string;
  createdAt: string;
  /** A Profaily account per mode, so switching between Sandbox and live never mixes partners. */
  profaily: { sandbox?: Account; live?: Account };
};
export type Video = { id: string; userId: string; postId: string; title: string; caption: string; filename: string; mode: "sandbox" | "live"; createdAt: string };
type Data = { users: User[]; videos: Video[] };

const FILE = path.join(process.cwd(), ".data", "db.json");
const read = (): Data => {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return { users: [], videos: [] }; }
};
const write = (d: Data) => {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(d, null, 2));
};

export const db = {
  users: () => read().users,
  userById: (id: string) => read().users.find((u) => u.id === id) ?? null,
  userByEmail: (email: string) => read().users.find((u) => u.email === email.trim().toLowerCase()) ?? null,
  saveUser: (u: User) => {
    const d = read();
    const i = d.users.findIndex((x) => x.id === u.id);
    if (i >= 0) d.users[i] = u; else d.users.push(u);
    write(d);
  },
  deleteUser: (id: string) => {
    const d = read();
    d.users = d.users.filter((u) => u.id !== id);
    d.videos = d.videos.filter((v) => v.userId !== id);
    write(d);
  },
  videosOf: (userId: string) => read().videos.filter((v) => v.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  video: (id: string) => read().videos.find((v) => v.id === id) ?? null,
  saveVideo: (v: Video) => {
    const d = read();
    d.videos.push(v);
    write(d);
  },
};
