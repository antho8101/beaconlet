import type { Metadata } from "next";
import { Bricolage_Grotesque, Schibsted_Grotesk } from "next/font/google";
import { CookieBanner } from "@/components/CookieBanner";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
});

const text = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-text",
});

export const metadata: Metadata = {
  title: "Beaconlet",
  description: "A message arrives on a watched social network. Your agent receives the signal and your reply instruction.",
};

const themeBoot = `try{var t=localStorage.getItem("beaconlet-theme");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className={`${display.variable} ${text.variable}`}>
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
