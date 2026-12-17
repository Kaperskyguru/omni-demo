# Omni: a sample partner product, for demos

Omni is a small made-up product ("a workspace where teams make short video") that does what a real Profaily
Platform partner does: it signs its users up, sends them to a hosted page to connect their social channels,
uploads their videos and sends them out, all through the Profaily Platform API. Everything the partner would
build is here, in about 800 lines, so it can be read as well as shown.

## What it shows, in order

1. **Omni sign-up** creates a Profaily *customer* and a *brand* (`POST /customers`, `POST /brands`).
2. **Connect socials** asks for a single-use link (`POST /customers/{id}/connect-links`) and sends the user to the
   hosted page that carries Omni's name. They come back to Omni when they are done.
3. **Channels** lists what is connected (`GET /brands/{id}/channels`).
4. **New video** uploads the file (`POST /media/uploads`, PUT, `…/complete`), makes a post (`POST /posts`) and
   distributes it (`POST /posts/{id}/publish`).
5. **The video page** follows each channel until it is posted (`GET /posts/{id}/status`).

The partner key never reaches the browser: every call is made by Omni's server (`lib/profaily.ts`).

## Run it

You need the Profaily dev stack running: the API on `:9000` and the app on `:3002` (it hosts the connect page).

```
cd omni-demo
npm install        # first time only
cp .env.example .env.local   # then fill in the two keys (already done on this machine)
npm run dev        # Omni is on http://localhost:3100
```

`DEMO_MODE` in `.env.local`:

| Mode | Key used | What happens when a video is sent |
|---|---|---|
| `sandbox` | the Omni Sandbox partner | Every check runs and each channel shows **Posted in test mode**. Nothing reaches a platform. Safe to rehearse. |
| `live` | the Omni Launch partner | The video is really posted to the accounts the user connects. |

Change it, restart `npm run dev`. `/demo` (not linked anywhere) shows the mode, the ids and a **Reset** button.

## Before every demo

```
npm run reset      # clean slate, then recreates the demo login: ada@omni.test / demo-password-1
npm run reset -- --empty   # clean slate only, to sign up from scratch
```

Omni must be running (`npm run dev`) so the demo login can be recreated. In Sandbox mode the login comes with four
test channels. The Sandbox partner has room for two accounts; a reset frees them.

## Deploying to Netlify

`netlify.toml` is included (Next.js plugin). Netlify's functions have a read-only disk, so on Netlify Omni keeps
its data in **Netlify Blobs** (set up by Netlify itself; nothing to configure) instead of `.data`.

Set these in the site's environment variables, then redeploy:

| Variable | Value |
|---|---|
| `OMNI_ORIGIN` | the site's own address, for example `https://profaily-omni-demo.netlify.app` |
| `PROFAILY_API` | the Profaily API you are demoing against, for example `https://api.useprofaily.com/public/v1` |
| `PROFAILY_KEY_SANDBOX` / `PROFAILY_KEY_LIVE` | the two partner keys for that API |
| `DEMO_MODE` | `sandbox` or `live` |
| `OMNI_SESSION_SECRET` | any long random string |

Also register the site's address as a **return address** for the partner (Settings, Platform, Return addresses),
for example `https://profaily-omni-demo.netlify.app/`. Without it the connect link is refused.

Limits of a hosted function: a request of about 6 MB, so videos are capped at **5 MB** (the sample video is 0.2 MB);
and each request must be short, which is why sending a video is split into steps that the video's page advances.
There is no demo login on Netlify until someone signs up; use Get started.

## Rehearsing without real accounts

In `sandbox` mode you can skip the real sign-ins: sign up, then run
`scripts/seed-test-channels.sh <brand id>` (the brand id is on `/demo`). It adds four test channels to that
brand in your **local** database only, so Channels and New video are populated and a send ends in
"Posted in test mode". For the real thing, click Connect socials and sign in to your own accounts.

## Talk track (about 6 minutes)

1. *Omni's landing page.* "This is your product. Omni is where your users make video."
2. *Sign up.* "Your user signs up. Behind that form your server made one call to create them at Profaily."
3. *Connect socials.* "They choose Connect socials. One call returns a single-use link. This page is Profaily's,
   but it carries your name, and they sign in on each platform's own page. They never get a Profaily account."
4. *Back in Omni, Channels.* "They are back in your product, with their channels listed from the API."
5. *New video.* Use a sample video or drop a file. "One upload, one caption, pick channels, send."
6. *The video page.* "Your product follows each channel until it is live. In Sandbox this reads Posted in test
   mode; with a live key it is a real post."
7. *Show `lib/profaily.ts`.* "That is the whole integration."
8. *Pricing.* "You pay a platform fee for the first 20 brands, then by brand in use."

## Not covered

Omni receives no webhooks (it polls the status), and it has no billing: it is the partner's product, so what its
users pay Omni is Omni's business. Passwords and sessions are demo-grade.
# omni-demo
