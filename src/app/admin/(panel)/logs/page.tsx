import { adminRpc as rpc } from "@/lib/server/admin";
import { H1, fmtDate } from "@/components/admin";
import Link from "next/link";

type Log = { id: number; created_at: string; workflow: string; step: string; status: string; lead_id: string | null; detail: string };
const color: Record<string, string> = { success: "text-green-800", skipped: "text-muted", error: "text-red-800 font-semibold" };

export default async function Logs() {
  const logs = await rpc<Log[]>("admin_list", { p_table: "automation_logs", p_limit: 300 });
  return (
    <>
      <H1>Automation logs</H1>
      <p className="text-sm text-muted mb-4">Every workflow step is recorded. “Skipped” means the integration is not configured yet.</p>
      <div className="bg-white border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase tracking-wider text-muted border-b border-line"><tr>{["Time", "Workflow", "Step", "Status", "Detail"].map((h) => <th key={h} className="text-start p-3 font-normal">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-3 whitespace-nowrap">{fmtDate(l.created_at)}</td>
                <td className="p-3">{l.workflow}</td>
                <td className="p-3">{l.step}</td>
                <td className={`p-3 ${color[l.status]}`}>{l.status}</td>
                <td className="p-3 text-xs">{l.detail} {l.lead_id && <Link className="underline" href={`/admin/leads/${l.lead_id}`}>lead</Link>}</td>
              </tr>
            ))}
            {!logs.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No activity yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
