import Link from "next/link";
import { Container } from "@/components/ui";

// Locale is not available here, so the message is shown in all three languages.
export default function NotFound() {
  return (
    <Container className="py-32">
      <p className="eyebrow">404</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">Page not found</h1>
      <p className="mt-4 text-lg text-ink-soft" lang="ru">Страница не найдена</p>
      <p className="mt-1 text-lg text-ink-soft" lang="ar" dir="rtl">الصفحة غير موجودة</p>
      <div className="mt-10 flex gap-6 text-sm">
        <Link href="/en" className="underline decoration-ochre underline-offset-4">Home</Link>
        <Link href="/ru" className="underline decoration-ochre underline-offset-4">Главная</Link>
        <Link href="/ar" className="underline decoration-ochre underline-offset-4">الرئيسية</Link>
      </div>
    </Container>
  );
}
