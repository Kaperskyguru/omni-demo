import { readJson, writeJson } from "./store";

/** Omni's own data, in one JSON document. A real product would use a database; this is a demo. */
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
/** processing: the file is uploaded and Profaily is preparing it. distributing: the post was made and published. failed: it cannot go out. */
export type Video = {
  id: string;
  userId: string;
  title: string;
  caption: string;
  filename: string;
  mode: "sandbox" | "live";
  createdAt: string;
  mediaId: string;
  channelIds: string[];
  state: "processing" | "distributing" | "failed";
  postId?: string;
  error?: string;
};
type Data = { users: User[]; videos: Video[] };

const KEY = "db.json";
const read = (): Promise<Data> => readJson<Data>(KEY, { users: [], videos: [] });
const write = (d: Data) => writeJson(KEY, d);

export const db = {
  userById: async (id: string) => (await read()).users.find((u) => u.id === id) ?? null,
  userByEmail: async (email: string) => (await read()).users.find((u) => u.email === email.trim().toLowerCase()) ?? null,
  saveUser: async (u: User) => {
    const d = await read();
    const i = d.users.findIndex((x) => x.id === u.id);
    if (i >= 0) d.users[i] = u; else d.users.push(u);
    await write(d);
  },
  deleteUser: async (id: string) => {
    const d = await read();
    d.users = d.users.filter((u) => u.id !== id);
    d.videos = d.videos.filter((v) => v.userId !== id);
    await write(d);
  },
  videosOf: async (userId: string) => (await read()).videos.filter((v) => v.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  video: async (id: string) => (await read()).videos.find((v) => v.id === id) ?? null,
  saveVideo: async (v: Video) => {
    const d = await read();
    const i = d.videos.findIndex((x) => x.id === v.id);
    if (i >= 0) d.videos[i] = v; else d.videos.push(v);
    await write(d);
  },
};
