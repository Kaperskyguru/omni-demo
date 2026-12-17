import Link from "next/link";
import { Mark } from "@/components/Mark";

export default async function Signup({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="auth">
      <div className="auth-card">
        <Mark />
        <h1>Create your Omni account</h1>
        <p className="sub">Free to start. No card.</p>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <form method="post" action="/api/auth/signup">
          <label className="field">Your name<input name="name" required autoComplete="name" placeholder="Ada Okafor" /></label>
          <label className="field">Email<input name="email" type="email" required autoComplete="email" placeholder="ada@company.com" /></label>
          <label className="field">Password<input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" /></label>
          <button className="btn accent" type="submit">Create account</button>
        </form>
        <p className="alt">Already have an account? <Link href="/login">Log in</Link></p>
      </div>
    </main>
  );
}
