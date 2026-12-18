import { Cormorant_Garamond, Manrope } from "next/font/google";

export const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-header-display",
});
export const body = Manrope({ subsets: ["latin"], variable: "--font-header-body" });