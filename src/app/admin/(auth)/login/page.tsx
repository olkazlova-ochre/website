import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/session";
import { LoginForm } from "./LoginForm";
import { Logo } from "@/components/Logo";

export default async function Login() {
  if (await getSession()) redirect("/admin");
  return (
    <div className="min-h-screen grid place-items-center px-6">
      <div className="w-full max-w-sm">
        <Logo />
        <h1 className="display mt-8 text-4xl">Studio admin</h1>
        <p className="mt-2 text-sm text-muted">Authorised access only.</p>
        <LoginForm />
      </div>
    </div>
  );
}
