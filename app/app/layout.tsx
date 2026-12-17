import { redirect } from "next/navigation";
import { Mark } from "@/components/Mark";
import { NavLink } from "@/components/NavLink";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  return (
    <div className="shell">
      <aside className="side">
        <Mark href="/app" />
        <nav aria-label="Main">
          <NavLink href="/app" exact>Home</NavLink>
          <NavLink href="/app/videos">Videos</NavLink>
          <NavLink href="/app/channels">Channels</NavLink>
        </nav>
        <div className="me">
          <b>{user.name}</b>
          <span>{user.email}</span>
          <form method="post" action="/api/auth/logout"><button type="submit">Log out</button></form>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
