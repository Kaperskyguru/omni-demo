import fs from "node:fs";
import path from "node:path";

/**
 * Where Omni keeps its own data. Locally: files under .data. On Netlify (a serverless runtime with a read-only,
 * throw-away disk): Netlify Blobs, which the platform configures by itself. A real product would use a database.
 */
const onNetlify = () => !!(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.NETLIFY_DEV);

const blobs = async () => {
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name: "omni-demo", consistency: "strong" });
};
const file = (key: string) => path.join(process.cwd(), ".data", key);

export const readJson = async <T>(key: string, fallback: T): Promise<T> => {
  if (onNetlify()) return ((await (await blobs()).get(key, { type: "json" })) as T | null) ?? fallback;
  try { return JSON.parse(fs.readFileSync(file(key), "utf8")) as T; } catch { return fallback; }
};

export const writeJson = async (key: string, value: unknown): Promise<void> => {
  if (onNetlify()) { await (await blobs()).setJSON(key, value); return; }
  fs.mkdirSync(path.dirname(file(key)), { recursive: true });
  fs.writeFileSync(file(key), JSON.stringify(value, null, 2));
};

export const putBytes = async (key: string, bytes: Buffer): Promise<void> => {
  if (onNetlify()) { await (await blobs()).set(key, new Uint8Array(bytes).buffer as ArrayBuffer); return; }
  fs.mkdirSync(path.dirname(file(key)), { recursive: true });
  fs.writeFileSync(file(key), bytes);
};

export const getBytes = async (key: string): Promise<Buffer | null> => {
  if (onNetlify()) {
    const data = await (await blobs()).get(key, { type: "arrayBuffer" });
    return data ? Buffer.from(data) : null;
  }
  try { return fs.readFileSync(file(key)); } catch { return null; }
};
