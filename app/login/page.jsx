import { redirect } from "next/navigation";

export default function LoginRedirect({ searchParams }) {
  const next = typeof searchParams?.next === "string" ? searchParams.next : "";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "";
  redirect(safeNext ? `/sign-in?next=${encodeURIComponent(safeNext)}` : "/sign-in");
}
