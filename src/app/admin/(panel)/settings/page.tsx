import { adminRpc as rpc } from "@/lib/server/admin";
import { saveSetting } from "../../actions";
import { H1 } from "@/components/admin";

type S = {
  contact?: { whatsapp_number?: string; telegram_username?: string; telegram_bot_username?: string; email?: string; booking_url?: string };
  budget_ranges?: { id: string; label: string; label_ru?: string; label_ar?: string; points: number }[];
  scoring?: { thresholds?: { high: number; qualified: number; potential: number }; timeline_points?: Record<string, number> };
  automation?: { follow_up_days?: number };
};

const input = "border border-ink/30 bg-white px-3 py-2 text-sm w-full";

export default async function Settings() {
  const s = await rpc<S>("admin_settings", {});
  const c = s.contact || {};
  const budgets = [...(s.budget_ranges || []), { id: "", label: "", label_ru: "", label_ar: "", points: 0 }];
  const th = s.scoring?.thresholds || { high: 80, qualified: 60, potential: 40 };
  const tl = s.scoring?.timeline_points || {};
  return (
    <>
      <H1>Website settings</H1>
      <section className="bg-white border border-line p-6 mb-8">
        <h2 className="font-semibold">Contact channels</h2>
        <p className="text-sm text-muted mb-5">Buttons for WhatsApp and Telegram appear on the website as soon as these are filled in (within about a minute).</p>
        <form action={saveSetting} className="grid gap-4 md:grid-cols-2 text-sm">
          <input type="hidden" name="key" value="contact" />
          <label>WhatsApp number (with country code, e.g. +971501234567)<input name="whatsapp_number" defaultValue={c.whatsapp_number} className={input} placeholder="+..." /></label>
          <label>Studio Telegram username (without @)<input name="telegram_username" defaultValue={c.telegram_username} className={input} /></label>
          <label>Telegram bot username (without @), if the bot is active<input name="telegram_bot_username" defaultValue={c.telegram_bot_username} className={input} /></label>
          <label>Public studio email<input name="email" type="email" defaultValue={c.email} className={input} /></label>
          <label className="md:col-span-2">Online booking link (Cal.com or Calendly, optional)<input name="booking_url" defaultValue={c.booking_url} className={input} placeholder="https://cal.com/..." /></label>
          <div><button className="bg-ink text-paper px-5 py-2">Save contact channels</button></div>
        </form>
      </section>

      <section className="bg-white border border-line p-6 mb-8">
        <h2 className="font-semibold">Budget ranges (inquiry form)</h2>
        <p className="text-sm text-muted mb-5">Points (0–30) feed the lead score. Leave a row&apos;s label empty to remove it. Russian and Arabic labels are optional; known ranges are translated automatically.</p>
        <form action={saveSetting} className="text-sm">
          <input type="hidden" name="key" value="budget_ranges" />
          <div className="grid grid-cols-[1fr_2fr_2fr_2fr_80px] gap-2 text-xs text-muted mb-1"><span>ID</span><span>Label (EN)</span><span>Label (RU)</span><span>Label (AR)</span><span>Points</span></div>
          {budgets.map((b, i) => (
            <div key={i} className="grid grid-cols-[1fr_2fr_2fr_2fr_80px] gap-2 mb-2">
              <input name="b_id" defaultValue={b.id} className={input} placeholder="new_id" />
              <input name="b_label" defaultValue={b.label} className={input} />
              <input name="b_label_ru" defaultValue={b.label_ru} className={input} />
              <input name="b_label_ar" defaultValue={b.label_ar} className={input} dir="rtl" />
              <input name="b_points" type="number" min="0" max="30" defaultValue={b.points} className={input} />
            </div>
          ))}
          <button className="mt-3 bg-ink text-paper px-5 py-2">Save budget ranges</button>
        </form>
      </section>

      <section className="bg-white border border-line p-6 mb-8">
        <h2 className="font-semibold">Lead scoring</h2>
        <p className="text-sm text-muted mb-5">Saving re-scores all existing leads. Priority leads (score at or above “High”) trigger an internal alert and a follow-up reminder.</p>
        <form action={saveSetting} className="grid gap-4 md:grid-cols-3 text-sm">
          <input type="hidden" name="key" value="scoring" />
          <label>High priority from<input name="high" type="number" min="1" max="100" defaultValue={th.high} className={input} /></label>
          <label>Qualified from<input name="qualified" type="number" min="1" max="100" defaultValue={th.qualified} className={input} /></label>
          <label>Potential from<input name="potential" type="number" min="1" max="100" defaultValue={th.potential} className={input} /></label>
          {["immediately", "2_weeks", "1_month", "3_months", "flexible"].map((k) => (
            <label key={k}>Timeline “{k.replace("_", " ")}” points (0–15)<input name={`tl_${k}`} type="number" min="0" max="15" defaultValue={tl[k] ?? 0} className={input} /></label>
          ))}
          <div className="md:col-span-3"><button className="bg-ink text-paper px-5 py-2">Save scoring rules</button></div>
        </form>
      </section>

      <section className="bg-white border border-line p-6">
        <h2 className="font-semibold">Follow-up automation</h2>
        <form action={saveSetting} className="mt-4 flex items-end gap-4 text-sm">
          <input type="hidden" name="key" value="automation" />
          <label>Flag active leads with no activity after (days)<input name="follow_up_days" type="number" min="1" max="90" defaultValue={s.automation?.follow_up_days ?? 7} className={input} /></label>
          <button className="bg-ink text-paper px-5 py-2">Save</button>
        </form>
      </section>
    </>
  );
}
