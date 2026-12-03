import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter", weight: "100 900", display: "swap",
});

export const metadata: Metadata = {
  title: { default: "CaptureReliability", template: "%s | CaptureReliability" },
  description: "FMECA and asset reliability for a fictional carbon capture plant.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={inter.variable}><body>
    <a className="skip" href="#main">Skip to content</a>{children}
  </body></html>;
}
