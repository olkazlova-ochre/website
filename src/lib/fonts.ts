import { Cormorant_Garamond, Manrope, Noto_Naskh_Arabic, IBM_Plex_Sans_Arabic } from "next/font/google";

export const displayLatin = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display-latin",
  display: "swap",
});
export const bodyLatin = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-body-latin", display: "swap" });
export const displayArabic = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--font-display-arabic", display: "swap", preload: false });
export const bodyArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["300", "400", "500", "600"], variable: "--font-body-arabic", display: "swap", preload: false });

export const fontVariables = [displayLatin.variable, bodyLatin.variable, displayArabic.variable, bodyArabic.variable].join(" ");
