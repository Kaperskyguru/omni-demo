import fs from "node:fs";
import path from "node:path";

/**
 * Where Omni keeps its own data: one small record per key, so two requests at once never overwrite each other's
 * records. Locally: files under .data. On Netlify (a serverless runtime with a read-only, throw-away disk):
 * Netlify Blobs, which the platform configures by itself. A real product would use a database.
 */
const onNetlify = () => !!(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.NETLIFY_DEV);

const blobs = async () => {
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name: "omni-demo", consistency: "strong" });
};
const ROOT = path.join(process.cwd(), ".data");
/** A key becomes a path under .data and never anywhere else: a key that would leave it is refused. */
const file = (key: string) => {
  const p = path.resolve(ROOT, key);
  if (p !== ROOT && !p.startsWith(ROOT + path.sep)) throw new Error("That key is outside the data folder.");
  return p;
};

export const readJson = async <T>(key: string): Promise<T | null> => {
  if (onNetlify()) return ((await (await blobs()).get(key, { type: "json" })) as T | null) ?? null;
  try { return JSON.parse(fs.readFileSync(file(key), "utf8")) as T; } catch { return null; }
};

export const writeJson = async (key: string, value: unknown): Promise<void> => {
  if (onNetlify()) { await (await blobs()).setJSON(key, value); return; }
  fs.mkdirSync(path.dirname(file(key)), { recursive: true });
  fs.writeFileSync(file(key), JSON.stringify(value, null, 2));
};

/** Write only if nothing is there yet, atomically: true if this call made the record, false if it already existed. */
export const createJson = async (key: string, value: unknown): Promise<boolean> => {
  if (onNetlify()) return (await (await blobs()).setJSON(key, value, { onlyIfNew: true })).modified;
  fs.mkdirSync(path.dirname(file(key)), { recursive: true });
  try { fs.writeFileSync(file(key), JSON.stringify(value, null, 2), { flag: "wx" }); return true; } catch (e) { if ((e as NodeJS.ErrnoException).code === "EEXIST") return false; throw e; }
};

export const deleteKey = async (key: string): Promise<void> => {
  if (onNetlify()) { await (await blobs()).delete(key); return; }
  fs.rmSync(file(key), { force: true });
};

export const listKeys = async (prefix: string): Promise<string[]> => {
  if (onNetlify()) return (await (await blobs()).list({ prefix })).blobs.map((b) => b.key);
  const dir = file(prefix);
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.posix.join(prefix, e.name)); } catch { return []; }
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
