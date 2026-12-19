import "server-only";
import { esc } from "./notify";
import { dirOf, type Locale } from "@/lib/i18n";

/** Simple branded email: inline styles only, works in every client. */
export function renderEmail(locale: Locale, body: string, signoff: string, extra?: { linkLabel?: string; link?: string; footer?: string }) {
  const dir = dirOf(locale);
  const align = dir === "rtl" ? "right" : "left";
  const paras = body.split("\n\n").map((p) => `<p style="margin:0 0 16px;line-height:1.65">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const button = extra?.link && extra.linkLabel ? `<p style="margin:24px 0"><a href="${esc(extra.link)}" style="background:#16120e;color:#f4efe6;padding:12px 22px;text-decoration:none;display:inline-block">${esc(extra.linkLabel)}</a></p>` : "";
  const html = `<!doctype html><html lang="${locale}" dir="${dir}"><body style="margin:0;background:#f4efe6;font-family:Arial,Helvetica,sans-serif;color:#16120e">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe6"><tr><td align="center" style="padding:32px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;text-align:${align}" dir="${dir}">
<tr><td style="padding:28px 32px;border-bottom:1px solid #d6cbbb;letter-spacing:6px;font-family:Georgia,serif;font-size:20px" dir="ltr">OCHRE</td></tr>
<tr><td style="padding:32px;font-size:15px">${paras}${button}<p style="margin:24px 0 0;line-height:1.6;color:#6b6157">${esc(signoff).replace(/\n/g, "<br>")}</p></td></tr>
${extra?.footer ? `<tr><td style="padding:20px 32px;border-top:1px solid #d6cbbb;font-size:12px;color:#6b6157">${extra.footer}</td></tr>` : ""}
</table></td></tr></table></body></html>`;
  const text = `${body}${extra?.link ? `\n\n${extra.link}` : ""}\n\n${signoff}`;
  return { html, text };
}
