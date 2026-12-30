import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kindred — Your AI companion",
  description: "A thoughtful AI companion experience shaped around your personality, memories and imagination.",
  applicationName: "Kindred",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
