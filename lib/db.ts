import crypto from "node:crypto";
import { createJson, deleteKey, listKeys, readJson, writeJson } from "./store";

/** Omni's own data. A real product would use a database; this is a demo. */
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

const emailKey = (email: string) => `emails/${crypto.createHash("sha256").update(email.trim().toLowerCase()).digest("hex")}.json`;
const userKey = (id: string) => `users/${id}.json`;
const videoKey = (userId: string, id: string) => `videos/${userId}/${id}.json`;
export const uploadKey = (userId: string, id: string) => `uploads/${userId}/${id}.mp4`;

/** One record per user and per video, so concurrent requests never overwrite each other. The email is claimed atomically. */
export const db = {
  userById: (id: string) => readJson<User>(userKey(id)),
  userByEmail: async (email: string) => {
    const ref = await readJson<{ id: string }>(emailKey(email));
    return ref ? db.userById(ref.id) : null;
  },
  /** False when that email already has an account. The email is claimed first and atomically, so two sign-ups with one email cannot both succeed. */
  createUser: async (u: User): Promise<boolean> => {
    if (!(await createJson(emailKey(u.email), { id: u.id }))) return false;
    await writeJson(userKey(u.id), u);
    return true;
  },
  saveUser: (u: User) => writeJson(userKey(u.id), u),
  deleteUser: async (id: string) => {
    const u = await db.userById(id);
    for (const k of await listKeys(`videos/${id}/`)) {
      await deleteKey(k);
      await deleteKey(uploadKey(id, k.split("/").pop()!.replace(/\.json$/, "")));
    }
    if (u) await deleteKey(emailKey(u.email));
    await deleteKey(userKey(id));
  },
  videosOf: async (userId: string) => {
    const all = await Promise.all((await listKeys(`videos/${userId}/`)).map((k) => readJson<Video>(k)));
    return all.filter((v): v is Video => !!v).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  video: (userId: string, id: string) => readJson<Video>(videoKey(userId, id)),
  saveVideo: (v: Video) => writeJson(videoKey(v.userId, v.id), v),
};
