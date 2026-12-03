"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo, Wordmark } from "@/components/Logo";

const LINKS = [
  ["Try it", "#try"],
  ["How it works", "#how"],
  ["Why trust it", "#why"],
  ["Attribution", "#attribution"],
  ["Traps", "#traps"],
  ["FAQ", "#faq"],
] as const;

// Clear and full width over the green sky at the top; a floating white glass
// pill once the page scrolls.
export function Nav() {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const on = () => setStuck(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-2.5 md:px-4">
      <header
        className={`pointer-events-auto flex w-full items-center justify-between transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          stuck
            ? "mt-3 max-w-[1200px] rounded-full bg-white/80 px-4 py-2.5 shadow-[0_8px_30px_rgba(0,60,30,0.12)] ring-1 ring-black/5 backdrop-blur-xl"
            : "mt-0 max-w-full px-4 py-5 md:px-10"
        }`}
      >
        <Link href="/" className={`flex items-center gap-2.5 transition-colors duration-500 ${stuck ? "text-[#17171a]" : "text-white"}`}>
          <Logo size={36} />
          <Wordmark className="text-[22px]" />
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map(([label, href]) => (
            <a
              key={href}
              href={href}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                stuck ? "text-[#55544f] hover:bg-black/5 hover:text-[#17171a]" : "text-white/85 hover:bg-white/15 hover:text-white"
              }`}
            >
              {label}
            </a>
          ))}
        </nav>
        <Link
          href="/dashboard"
          className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-500 ${
            stuck ? "bg-[#17171a] text-white hover:bg-[#2c2c30]" : "bg-white text-[#00602f] hover:bg-white/90"
          }`}
        >
          Open dashboard
        </Link>
      </header>
    </div>
  );
}
