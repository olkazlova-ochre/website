"use client";

import { useActionState } from "react";
import { changePassword } from "../../actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {});
  const input = "border border-ink/30 bg-white px-3 py-2 text-sm w-full";
  return (
    <form action={action} className="space-y-4 text-sm">
      <label className="block">Current password<input name="current" type="password" autoComplete="current-password" required className={input} /></label>
      <label className="block">New password (12+ characters)<input name="next" type="password" autoComplete="new-password" minLength={12} required className={input} /></label>
      <label className="block">Repeat new password<input name="confirm" type="password" autoComplete="new-password" required className={input} /></label>
      {state?.error && <p className="text-red-800" role="alert">{state.error}</p>}
      {state?.ok && <p className="text-green-800" role="status">Password updated.</p>}
      <button disabled={pending} className="bg-ink text-paper px-5 py-2">Update password</button>
    </form>
  );
}
