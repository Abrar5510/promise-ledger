import type { Metadata } from "next";
import { Spline_Sans } from "next/font/google";
import "./globals.css";

const spline = Spline_Sans({
  variable: "--font-spline",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Promise Ledger",
  description: "Every promise Fieldday has made for Riverside, and the ones that clash.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spline.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
