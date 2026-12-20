import type { Metadata, Viewport } from "next";
import { Anuphan, Chakra_Petch } from "next/font/google";
import { camp } from "@/content";
import "./globals.css";

const display = Chakra_Petch({ variable: "--font-chakra", subsets: ["thai", "latin"], weight: ["500", "600"] });
const body = Anuphan({ variable: "--font-anuphan", subsets: ["thai", "latin"] });

export const metadata: Metadata = {
  title: { default: `${camp.name} เปิดรับสมัคร`, template: `%s | ${camp.name}` },
  description: `${camp.hero.lead} ${camp.hero.date}`,
};

export const viewport: Viewport = { themeColor: "#0d0d0d", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" data-look={camp.look} className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
