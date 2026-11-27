import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TrueChart",
  description: "Do AI agents build charts that tell the truth? Validated tasks, code oracles and failure attribution.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex"><Suspense fallback={<aside className="hidden w-60 md:block" />}><Sidebar /></Suspense><main className="min-w-0 flex-1 p-5 md:p-8"><div className="mx-auto max-w-6xl">{children}</div></main></body>
    </html>
  );
}
