"use client";

import { useActionState } from "react";
import { login } from "../../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="block text-sm mb-1">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="w-full border border-ink/30 bg-white px-3 py-2.5" />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm mb-1">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="w-full border border-ink/30 bg-white px-3 py-2.5" />
      </div>
      {state?.error && <p className="text-sm text-red-800" role="alert">{state.error}</p>}
      <button disabled={pending} className="w-full bg-ink text-paper py-3 hover:bg-ochre-deep disabled:opacity-60">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
