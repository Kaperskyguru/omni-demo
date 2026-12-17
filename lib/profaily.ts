import crypto from "node:crypto";

/**
 * Omni's connection to the Profaily Platform API. Everything here runs on Omni's server: the partner key never
 * reaches the browser. Omni creates a Profaily "customer" for each of its users, gives it one "brand", and then
 * acts for that customer with the `Profaily-Customer` header.
 */

export type Mode = "sandbox" | "live";
export const mode = (): Mode => (process.env.DEMO_MODE === "live" ? "live" : "sandbox");
const API = () => (process.env.PROFAILY_API ?? "http://localhost:9000/public/v1").replace(/\/$/, "");
const KEY = (m: Mode = mode()) => (m === "live" ? process.env.PROFAILY_KEY_LIVE : process.env.PROFAILY_KEY_SANDBOX) ?? "";
export const ORIGIN = () => (process.env.OMNI_ORIGIN ?? "http://localhost:3100").replace(/\/$/, "");

export class ProfailyError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

type Account = { customerId: string; brandId: string };

const call = async <T>(path: string, init: { method?: string; body?: unknown; customer?: string; headers?: Record<string, string>; as?: Mode } = {}): Promise<T> => {
  const key = KEY(init.as);
  if (!key) throw new ProfailyError(500, "NO_KEY", `No Profaily key is set for ${init.as ?? mode()} mode. See .env.local.`);
  const res = await fetch(API() + path, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.customer ? { "Profaily-Customer": init.customer } : {}),
      ...init.headers,
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const text = await res.text();
  let json: any = {};
  try { json = text ? JSON.parse(text) : {}; } catch { /* not json */ }
  if (!res.ok) {
    const e = json?.error ?? {};
    throw new ProfailyError(res.status, e.code ?? "ERROR", e.message ?? `Profaily answered ${res.status}`);
  }
  return json as T;
};

/** The account for one Omni user: created on first use, so a repeat never makes a second one. */
export const ensureAccount = async (userId: string, name: string, existing?: Account): Promise<Account> => {
  if (existing) return existing;
  const customer = await call<{ id: string }>("/customers", { method: "POST", body: { external_id: userId, name } });
  const brand = await call<{ id: string }>("/brands", { method: "POST", customer: customer.id, body: { name: `${name}'s workspace`, timezone: "Africa/Lagos" } });
  return { customerId: customer.id, brandId: brand.id };
};

export type Channel = {
  channel_id: string;
  platform: "tiktok" | "instagram" | "youtube" | "facebook";
  display_name: string | null;
  handle: string | null;
  status: string;
  needs_reconnect: boolean;
};
export const listChannels = async (a: Account): Promise<Channel[]> =>
  (await call<{ channels: Channel[] }>(`/brands/${a.brandId}/channels`, { customer: a.customerId })).channels;

/** Where to send the user to connect (or reconnect) channels: a single-use link to a page with Omni's name on it. */
export const connectLink = async (a: Account, reconnectChannelId?: string): Promise<string> => {
  const r = await call<{ url: string }>(`/customers/${a.customerId}/connect-links`, {
    method: "POST",
    body: { brand_id: a.brandId, return_url: `${ORIGIN()}/app/channels`, ...(reconnectChannelId ? { reconnect_channel_id: reconnectChannelId } : {}) },
  });
  return r.url;
};

export type Destination = { destination_id: string; channel_id: string; platform: string; status: string; attempts: number; platform_post_id: string | null; permalink: string | null; failure_reason: string | null; next_attempt_at: string | null };
export type PostStatus = { post_id: string; status: string; scheduled_at: string | null; destinations: Destination[] };
export const postStatus = async (a: Account, postId: string): Promise<PostStatus> => call<PostStatus>(`/posts/${postId}/status`, { customer: a.customerId });

export type Step = "uploading" | "processing" | "creating" | "distributing";

/** Upload a video, make a post from it and distribute it now: five calls, one key. */
export const distributeVideo = async (
  a: Account,
  file: { name: string; type: string; bytes: Buffer },
  input: { title: string; caption: string; channelIds: string[] },
  onStep: (s: Step) => void = () => {},
): Promise<string> => {
  const sha = crypto.createHash("sha256").update(file.bytes).digest("hex");
  onStep("uploading");
  const up = await call<{ upload_session_id: string; upload_url: string; required_headers: Record<string, string> }>("/media/uploads", {
    method: "POST",
    customer: a.customerId,
    body: { social_set_id: a.brandId, filename: file.name, content_type: file.type, size_bytes: file.bytes.length, sha256: sha },
  });
  const put = await fetch(up.upload_url, { method: "PUT", headers: up.required_headers, body: new Uint8Array(file.bytes) });
  if (!put.ok) throw new ProfailyError(502, "UPLOAD_FAILED", `The file store refused the upload (${put.status}).`);
  const done = await call<{ media_id: string; validation_status: string }>(`/media/uploads/${up.upload_session_id}/complete`, { method: "POST", customer: a.customerId, body: {} });

  onStep("processing");
  for (let i = 0; i < 60; i++) {
    const m = await call<{ status: string; failure_reason?: string | null }>(`/media/${done.media_id}`, { customer: a.customerId });
    if (m.status === "ready") break;
    if (m.status === "failed") throw new ProfailyError(422, "MEDIA_FAILED", m.failure_reason ?? "That video could not be processed.");
    await new Promise((r) => setTimeout(r, 1000));
    if (i === 59) throw new ProfailyError(504, "MEDIA_TIMEOUT", "The video is still processing. Try again in a moment.");
  }

  onStep("creating");
  const post = await call<{ post_id: string; version: string }>("/posts", {
    method: "POST",
    customer: a.customerId,
    headers: { "Idempotency-Key": crypto.randomUUID() },
    body: {
      social_set_id: a.brandId,
      media_ids: [done.media_id],
      title: input.title,
      caption: input.caption,
      channel_ids: input.channelIds,
      // YouTube asks, on every upload, whether the video is made for kids; TikTok needs an audience.
      platform_options: { youtube: { madeForKids: false }, tiktok: { privacy: "public" } },
    },
  });

  onStep("distributing");
  await call(`/posts/${post.post_id}/publish`, { method: "POST", customer: a.customerId, headers: { "Idempotency-Key": crypto.randomUUID() }, body: { version: post.version } });
  return post.post_id;
};

export const deleteCustomer = async (customerId: string, as: Mode): Promise<void> => {
  await call(`/customers/${customerId}`, { method: "DELETE", as });
};
