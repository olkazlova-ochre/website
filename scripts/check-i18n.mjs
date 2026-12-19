// Checks that the Russian and Arabic dictionaries are complete and native:
// same keys as English, no text left identical to English, and no stray Latin words in Arabic/Russian prose.
// Run: node --experimental-strip-types scripts/check-i18n.mjs
import en from "../src/lib/dictionaries/en.ts";
import ru from "../src/lib/dictionaries/ru.ts";
import ar from "../src/lib/dictionaries/ar.ts";

const ALLOWED_LATIN = /\b(OCHRE|WhatsApp|Telegram|UX\/UI|UX|UI|SEO|AI|3D|RTL|LCP|WCAG|AA|H1|XML|UTM|HTTPS|PDF|NDA|ESG|LP|BI|LED|SaaS|e-commerce|private equity|PowerPoint|Keynote|Google|Slides|Search Console|Vercel|Supabase|alt|hreflang|title|description|cookies|RSS|USD|ochre\.it\.com|@yourname|\/skip|\/start|\/services|\/portfolio|\/pricing|\/contact|\/consultation|\/language|EU|CIS|yourname|skip|Cookies)\b/g;
const SKIP_KEYS = new Set(["slug", "slugs", "id", "ids", "service", "siteName", "help"]);
let problems = 0;

function walk(a, b, path, lang) {
  if (typeof a === "string") {
    if (typeof b !== "string") return report(path, lang, "missing or wrong type");
    const key = path.split(".").pop();
    if (SKIP_KEYS.has(key) || /^\d+$/.test(key) && SKIP_KEYS.has(path.split(".").at(-2))) return;
    if (a === b && /[a-z]{4,}/i.test(a.replace(ALLOWED_LATIN, "")) ) report(path, lang, `identical to English: "${b.slice(0, 60)}"`);
    const stripped = b.replace(ALLOWED_LATIN, "").replace(/\{\w+\}/g, "").replace(/https?:\S+/g, "");
    const latinWords = stripped.match(/[A-Za-z]{4,}/g);
    if (latinWords) report(path, lang, `Latin words in ${lang} text: ${latinWords.slice(0, 5).join(", ")}`);
    return;
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b)) return report(path, lang, "should be a list");
    if (a.length !== b.length && !path.endsWith("industries")) report(path, lang, `list length ${b.length}, English has ${a.length}`);
    a.forEach((x, i) => walk(x, b[i], `${path}.${i}`, lang));
    return;
  }
  if (a && typeof a === "object") {
    if (!b || typeof b !== "object") return report(path, lang, "missing section");
    for (const k of Object.keys(a)) walk(a[k], b[k], path ? `${path}.${k}` : k, lang);
    for (const k of Object.keys(b)) if (!(k in a)) report(`${path}.${k}`, lang, "extra key not in English");
  }
}
function report(path, lang, msg) {
  problems++;
  console.log(`[${lang}] ${path}: ${msg}`);
}
walk(en.default ?? en, ru.default ?? ru, "", "ru");
walk(en.default ?? en, ar.default ?? ar, "", "ar");
console.log(problems ? `\n${problems} issue(s) found.` : "All dictionaries are complete and native.");
process.exit(problems ? 1 : 0);
