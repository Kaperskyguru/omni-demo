"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PlatformIcon, PLATFORM_NAME, type Platform } from "@/components/PlatformIcon";
import { MAX_BYTES } from "@/lib/limits";

type Chan = { id: string; platform: Platform; name: string; handle: string | null };

export function NewVideoForm({ channels }: { channels: Chan[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [picked, setPicked] = useState<string[]>(channels.map((c) => c.id));
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const useSample = async () => {
    const blob = await (await fetch("/sample.mp4")).blob();
    setFile(new File([blob], "launch-week.mp4", { type: "video/mp4" }));
    if (!title) setTitle("Behind the scenes: launch week");
    if (!caption) setCaption("A week of work in 30 seconds. What are you shipping next?");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!file) return setError("Choose a video first.");
    if (file.size > MAX_BYTES) return setError("This demo takes videos up to 5 MB. Use the sample video or a shorter clip.");
    if (!picked.length) return setError("Choose at least one channel.");
    const body = new FormData();
    body.set("file", file);
    body.set("title", title);
    body.set("caption", caption);
    picked.forEach((id) => body.append("channel", id));
    setBusy("Uploading your video…");
    const slow = setTimeout(() => setBusy("Preparing it for every channel…"), 4000);
    const later = setTimeout(() => setBusy("Sending it to your channels…"), 9000);
    try {
      const res = await fetch("/api/videos", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      router.push(`/home/videos/${json.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy("");
    } finally {
      clearTimeout(slow);
      clearTimeout(later);
    }
  };

  return (
    <form onSubmit={submit} className="form-grid">
      <div
        className={`drop${over ? " over" : ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) setFile(f); }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") input.current?.click(); }}
      >
        <b>{file ? "Video ready" : "Drop a video here"}</b>
        <span>{file ? "" : "or click to choose a file (MP4 or MOV, up to 5 MB)"}</span>
        {file ? <span className="picked">{file.name} · {(file.size / 1_000_000).toFixed(1)} MB</span> : null}
        <input ref={input} type="file" accept="video/mp4,video/quicktime" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <div className="actions" style={{ marginTop: 10 }}>
        <button type="button" className="btn ghost small" onClick={useSample}>Use a sample video</button>
      </div>

      <label className="field">Title<input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Behind the scenes: launch week" /></label>
      <label className="field">Caption<textarea value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Say something about this video" /></label>

      <div className="field" role="group" aria-labelledby="where">
        <span id="where">Send to</span>
        <div className="chan-pick">
          {channels.map((c) => (
            <label key={c.id}>
              <input type="checkbox" checked={picked.includes(c.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))} />
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}><PlatformIcon platform={c.platform} size={22} />{c.name}</span>
              <small>{PLATFORM_NAME[c.platform]}{c.handle ? ` · ${c.handle}` : ""}</small>
            </label>
          ))}
        </div>
      </div>

      {error ? <p className="error" role="alert">{error}</p> : null}
      {busy ? <p className="progress" role="status">{busy}</p> : null}
      <div className="actions">
        <button className="btn accent" type="submit" disabled={!!busy}>Send video now</button>
      </div>
    </form>
  );
}
