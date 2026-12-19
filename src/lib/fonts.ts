import { Unbounded, Onest, Playfair_Display, IBM_Plex_Mono, Reem_Kufi, IBM_Plex_Sans_Arabic } from "next/font/google";

/* Signal type system: Unbounded (display), Onest (text), Playfair italic (accent words), Plex Mono (labels). */
export const displayLatin = Unbounded({ subsets: ["latin", "cyrillic"], weight: ["300", "400", "600"], variable: "--font-display-latin", display: "swap" });
export const bodyLatin = Onest({ subsets: ["latin", "cyrillic"], variable: "--font-body-latin", display: "swap" });
export const accentLatin = Playfair_Display({ subsets: ["latin", "cyrillic"], style: ["italic"], weight: ["400"], variable: "--font-accent-latin", display: "swap" });
export const monoLatin = IBM_Plex_Mono({ subsets: ["latin", "cyrillic"], weight: ["400", "500"], variable: "--font-mono-latin", display: "swap", preload: false });
export const displayArabic = Reem_Kufi({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--font-display-arabic", display: "swap", preload: false });
export const bodyArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["300", "400", "500", "600"], variable: "--font-body-arabic", display: "swap", preload: false });

export const fontVariables = [displayLatin.variable, bodyLatin.variable, accentLatin.variable, monoLatin.variable, displayArabic.variable, bodyArabic.variable].join(" ");
