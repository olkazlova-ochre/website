import type { Locale } from "@/lib/i18n";

/**
 * Native typography engine.
 *
 * Translated websites give themselves away in small details long before anyone reads a sentence:
 * straight quotes in Russian, a hanging "в" at the end of a line, Latin commas between Arabic words,
 * a phone number that flips direction inside Arabic text. This module applies each market's own
 * typographic conventions to every string the site renders (dictionaries and blog posts alike),
 * so all three versions read as if they were written locally.
 */

const NBSP = "\u00A0";
const NNBSP = "\u202F"; // narrow no-break space
const LRI = "\u2066"; // left-to-right isolate
const PDI = "\u2069"; // pop directional isolate

// Short Russian words that must not be left hanging at the end of a line.
const RU_SHORT = "а|без|в|во|вы|да|для|до|же|за|и|из|к|ко|ли|на|над|не|ни|но|о|об|от|по|под|при|про|с|со|у|я|мы|их|ее|её|его|это|или|как|что|так";
const RU_HANGING = new RegExp(`(?<=^|[\\s(«„])(${RU_SHORT})[ \\t]+(?=\\S)`, "giu");
// Particles that attach to the previous word.
const RU_PARTICLES = /\s+(ли|же|бы|ж|б)(?=[\s.,!?;:)»]|$)/giu;

const EN_SHORT = /(?<=^|\s)(a|an|the|of|to|in|on|at|by|or|and|for|is)[ \t]+(?=\S)/gi;

const ARABIC = "\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF";
const AR_LETTER = new RegExp(`[${ARABIC}]`);

function ruQuotes(s: string): string {
  // Outer «ёлочки», inner „лапки“.
  let depth = 0;
  return s
    .replace(/[“”]/g, '"')
    .replace(/"/g, (_m, offset: number, str: string) => {
      const prev = offset > 0 ? str[offset - 1] : " ";
      const opening = /[\s(\[{«„—–-]/.test(prev) || offset === 0;
      if (opening) {
        depth++;
        return depth > 1 ? "„" : "«";
      }
      depth = Math.max(0, depth - 1);
      return depth >= 1 ? "“" : "»";
    });
}

function enQuotes(s: string): string {
  return s
    .replace(/(^|[\s(\[{—–-])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s(\[{—–-])'/g, "$1‘")
    .replace(/'/g, "’");
}

function polishRu(s: string): string {
  let out = ruQuotes(s);
  out = out.replace(/\s+-{1,2}\s+/g, " — "); // hyphen used as a dash
  out = out.replace(/\s—\s?/g, `${NBSP}— `); // dash never starts a line
  out = out.replace(/(\d)\s?%/g, `$1${NNBSP}%`);
  out = out.replace(/(\d)\s(?=(млн|млрд|тыс|₽|руб|USD|\$|AED|€|г\.|мин|ч\b))/g, `$1${NBSP}`);
  out = out.replace(RU_HANGING, (_m, word: string) => `${word}${NBSP}`);
  out = out.replace(RU_PARTICLES, `${NBSP}$1`);
  out = out.replace(/\.\.\./g, "…");
  return out;
}

function polishEn(s: string): string {
  let out = enQuotes(s);
  out = out.replace(/\s+--\s+/g, " — ");
  out = out.replace(/\.\.\./g, "…");
  out = out.replace(EN_SHORT, (_m, word: string) => `${word}${NBSP}`);
  return out;
}

/** Keep Latin-script runs that contain digits (phones, prices, dates, versions) left-to-right inside Arabic text. */
function isolateLtr(s: string): string {
  return s.replace(/(\+?\d[\d\s().-]{5,}\d)/g, (m) => `${LRI}${m}${PDI}`);
}

function polishAr(s: string): string {
  let out = s;
  // Latin punctuation directly after Arabic letters becomes Arabic punctuation.
  out = out.replace(new RegExp(`([${ARABIC}])\\s*,`, "g"), "$1،");
  out = out.replace(new RegExp(`([${ARABIC}])\\s*;`, "g"), "$1؛");
  out = out.replace(new RegExp(`([${ARABIC}])\\s*\\?`, "g"), "$1؟");
  // Quotes: Arabic uses «guillemets» in editorial text.
  if (AR_LETTER.test(out)) out = out.replace(/"([^"]+)"/g, "«$1»").replace(/[“”]([^“”]+)[“”]/g, "«$1»");
  out = out.replace(/\.\.\./g, "…");
  // Tatweel is decoration, never content.
  out = out.replace(/\u0640/g, "");
  return isolateLtr(out);
}

const KEEP = /^(https?:|mailto:|tel:|\/|[a-z0-9_]+$|[a-z0-9-]+$)/;

/** Apply native typographic rules for a locale to a single display string. */
export function polish(text: string, locale: Locale): string {
  if (!text || KEEP.test(text) || text.includes("{{") || /<\/?[a-z]/i.test(text)) return text;
  if (locale === "ru") return polishRu(text);
  if (locale === "ar") return polishAr(text);
  return polishEn(text);
}

// Keys whose values are identifiers, not prose.
const SKIP_KEYS = new Set(["slug", "slugs", "id", "ids", "service", "href", "url", "lang", "siteName"]);

/** Deeply apply `polish` to every display string in a dictionary object. */
export function polishDeep<T>(value: T, locale: Locale, key = ""): T {
  if (SKIP_KEYS.has(key)) return value;
  if (typeof value === "string") return polish(value, locale) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => polishDeep(v, locale, key)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = polishDeep(v, locale, k);
    return out as T;
  }
  return value;
}
