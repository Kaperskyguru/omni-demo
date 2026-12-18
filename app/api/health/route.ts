import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * What is actually running, so a deploy can be checked from a browser: open /api/health.
 * Only yes/no for every variable that matters. Never a value, never a path.
 */
export function GET() {
  const set = (k: string) => Boolean(process.env[k]);
  return NextResponse.json({
    ok: true,
    commit: process.env.SOURCE_COMMIT ?? process.env.COMMIT_SHA ?? null,
    node: process.version,
    port: process.env.PORT ?? null,
    mode: process.env.DEMO_MODE ?? "sandbox",
    env: {
      OMNI_ORIGIN: set("OMNI_ORIGIN"),
      PROFAILY_API: set("PROFAILY_API"),
      PROFAILY_KEY_SANDBOX: set("PROFAILY_KEY_SANDBOX"),
      PROFAILY_KEY_LIVE: set("PROFAILY_KEY_LIVE"),
      OMNI_SESSION_SECRET: set("OMNI_SESSION_SECRET"),
    },
  });
}
