import Link from "next/link";
import { Mark } from "@/components/Mark";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="auth">
      <div className="auth-card">
        <Mark />
        <h1>Welcome back</h1>
        <p className="sub">Log in to your Omni workspace.</p>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <form method="post" action="/api/auth/login">
          <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
          <label className="field">Password<input name="password" type="password" required autoComplete="current-password" /></label>
          <button className="btn accent" type="submit">Log in</button>
        </form>
        <p className="alt">New to Omni? <Link href="/signup">Create an account</Link></p>
      </div>
    </main>
  );
}
