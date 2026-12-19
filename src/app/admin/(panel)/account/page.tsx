import { H1 } from "@/components/admin";
import { PasswordForm } from "./PasswordForm";

export default function Account() {
  return (
    <>
      <H1>Account</H1>
      <section className="bg-white border border-line p-6 max-w-md">
        <h2 className="font-semibold mb-4">Change password</h2>
        <PasswordForm />
      </section>
    </>
  );
}
