import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuickServe POS",
  description: "A fast, focused point-of-sale workspace for modern quick-service teams.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
