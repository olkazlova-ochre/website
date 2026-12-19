export function whatsappLink(number: string | undefined, text: string): string | null {
  const digits = (number || "").replace(/[^\d]/g, "");
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function telegramLink(username: string | undefined, start?: string): string | null {
  const u = (username || "").replace(/^@/, "").trim();
  if (!/^[A-Za-z0-9_]{4,32}$/.test(u)) return null;
  return `https://t.me/${u}${start ? `?start=${encodeURIComponent(start)}` : ""}`;
}
