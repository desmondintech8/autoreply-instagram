import { Montserrat } from "next/font/google";

// See planning/02-design.md#3-typography (TY-01)
export const fontSans = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-montserrat",
});
