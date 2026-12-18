// Clean slate before a demo: delete every customer at both Profaily partners (Sandbox and live) and Omni's own data.
//   npm run reset            clean slate, then recreate the demo login (ada@omni.test / demo-password-1)
//   npm run reset -- --empty clean slate only; you sign up from scratch in the demo
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const env = {};
for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const m = /^\s*([A-Z0-9_]+)=(.*)$/.exec(l);
  if (m) env[m[1]] = m[2].trim();
}
const API = (env.PROFAILY_API ?? "http://localhost:9000/public/v1").replace(/\/$/, "");
for (const [label, key] of [["sandbox", env.PROFAILY_KEY_SANDBOX], ["live", env.PROFAILY_KEY_LIVE]]) {
  if (!key) { console.log(`${label}: no key, skipped`); continue; }
  const H = { Authorization: `Bearer ${key}` };
  const list = await (await fetch(`${API}/customers?limit=100`, { headers: H })).json();
  let n = 0;
  for (const c of list.customers ?? []) {
    const r = await fetch(`${API}/customers/${c.id}`, { method: "DELETE", headers: H });
    if (r.ok) n++;
  }
  console.log(`${label}: deleted ${n} customer${n === 1 ? "" : "s"}`);
}
fs.rmSync(path.join(process.cwd(), ".data"), { recursive: true, force: true });
console.log("Omni's own data cleared. Ready for a fresh sign-up.");

if (process.argv.includes("--empty")) process.exit(0);

// Recreate the demo login so it always works after a reset. Omni must be running for the sign-up.
const origin = (env.OMNI_ORIGIN ?? "http://localhost:3000").replace(/\/$/, "");
try {
  const form = new FormData();
  form.set("name", "Ada Okafor");
  form.set("email", "ada@omni.test");
  form.set("password", "demo-password-1");
  const res = await fetch(`${origin}/api/auth/signup`, { method: "POST", body: form, redirect: "manual" });
  if (res.status !== 303 || !(res.headers.get("location") ?? "").endsWith("/home")) throw new Error(`sign-up answered ${res.status} ${res.headers.get("location") ?? ""}`);
  console.log("Demo login ready: ada@omni.test / demo-password-1");
  if ((env.DEMO_MODE ?? "sandbox") === "sandbox") {
    // One record per user, found through the email's own record (lib/db.ts).
    const emailFile = path.join(process.cwd(), ".data", "emails", `${crypto.createHash("sha256").update("ada@omni.test").digest("hex")}.json`);
    const { id } = JSON.parse(fs.readFileSync(emailFile, "utf8"));
    const brand = JSON.parse(fs.readFileSync(path.join(process.cwd(), ".data", "users", `${id}.json`), "utf8")).profaily?.sandbox?.brandId;
    if (brand) {
      execFileSync("scripts/seed-test-channels.sh", [brand], { stdio: "pipe" });
      console.log("Four test channels added (Sandbox rehearsal).");
    }
  } else {
    console.log("Live mode: log in and use Connect socials to connect real accounts.");
  }
} catch (e) {
  console.log(`Could not recreate the demo login (${e.message}). Start Omni (npm run dev) and run: npm run reset`);
}
