import Link from "next/link";
import { requireAdmin } from "@/lib/server/session";
import { logout } from "../actions";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

const nav = [
  ["Overview", "/admin"],
  ["Leads", "/admin/leads"],
  ["Analytics", "/admin/analytics"],
  ["Blog", "/admin/blog"],
  ["Subscribers", "/admin/subscribers"],
  ["Automation logs", "/admin/logs"],
  ["Website settings", "/admin/settings"],
  ["Integrations", "/admin/integrations"],
  ["Account", "/admin/account"],
];

export default async function Panel({ children }: { children: React.ReactNode }) {
  const s = await requireAdmin();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="bg-ink text-paper p-6 lg:min-h-screen">
        <Link href="/admin" className="text-paper"><Logo /></Link>
        <nav className="mt-10">
          <ul className="space-y-1 text-sm">
            {nav.map(([label, href]) => <li key={href}><Link href={href} className="block px-2 py-2 hover:bg-paper/10">{label}</Link></li>)}
          </ul>
        </nav>
        <div className="mt-10 text-xs text-paper/60 break-all">{s.email}</div>
        <form action={logout} className="mt-3"><button className="text-xs underline">Sign out</button></form>
        <a href="/en" target="_blank" className="mt-6 block text-xs text-ochre-light">View website ↗</a>
      </aside>
      <main className="p-6 lg:p-10 max-w-[1300px]">{children}</main>
    </div>
  );
}
