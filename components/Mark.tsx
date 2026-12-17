import Link from "next/link";
export function Mark({ href = "/" }: { href?: string }) {
  return <Link href={href} className="mark"><i />Omni</Link>;
}
