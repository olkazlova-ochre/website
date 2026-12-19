import { resolve } from "@/lib/page";
import { rpc, dbConfigured } from "@/lib/server/db";
import { Container } from "@/components/ui";

export const metadata = { robots: { index: false } };

export default async function Unsubscribe({ params, searchParams }: PageProps<"/[lang]/unsubscribe">) {
  const { dict } = await resolve(params);
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  let ok = false;
  if (token && /^[a-f0-9]{20,64}$/.test(token) && dbConfigured()) {
    try {
      ok = await rpc<boolean>("unsubscribe_newsletter", { p_token: token });
    } catch {
      ok = false;
    }
  }
  return (
    <Container className="py-28 max-w-2xl">
      <h1 className="display text-5xl">{ok ? dict.newsletter.unsubscribedTitle : dict.newsletter.unsubscribeFailed}</h1>
      {ok && <p className="mt-6 text-lg text-ink-soft">{dict.newsletter.unsubscribedText}</p>}
    </Container>
  );
}
