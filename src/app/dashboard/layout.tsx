import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-dvh bg-[var(--bg)] font-sans text-[#17171a]">
      <Suspense fallback={<aside className="hidden w-64 md:block" />}>
        <Sidebar />
      </Suspense>
      <main className="min-w-0 flex-1 px-4 pb-16 pt-20 md:px-8 md:pt-8">
        <div className="mx-auto max-w-6xl"><Suspense fallback={<div className="h-64 animate-pulse rounded-[28px] bg-white/70" />}>{children}</Suspense></div>
      </main>
    </div>
  );
}
