"use client";

import { useEffect, useRef } from "react";
import { Glyph, type GlyphName } from "@/components/landing/Glyph";

type Part = string | { glyph: GlyphName; tone: "green" | "dark" | "red" | "blue" };

const TONE = { green: "bg-[#00a651]", dark: "bg-[#17171a]", red: "bg-[#e5484d]", blue: "bg-[#3e63dd]" };

// One sentence whose letters turn from grey to black as you scroll through it.
export function Statement({ lines }: { lines: Part[][] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const chars = Array.from(el.querySelectorAll<HTMLElement>("[data-ch]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = (p: number) => {
      chars.forEach((c, i) => {
        c.style.color = i / chars.length < p ? "#17171a" : "#b9b8b3";
      });
    };
    if (reduce) return paint(1);
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.8;
      const end = vh * 0.3;
      paint(Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * 0.6))));
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  return (
    <section ref={root} aria-label="What TrueChart is" className="px-4 pb-16 pt-24 md:pb-[72px] md:pt-[140px]">
      <p className="mx-auto flex max-w-[1000px] flex-col items-center gap-2.5 text-center text-[26px] font-medium leading-[1.25] tracking-[-0.9px] md:text-[52px] md:tracking-[-1.6px]">
        {lines.map((line, i) => (
          <span key={i} className="flex flex-wrap items-center justify-center gap-x-2.5 md:gap-x-3.5">
            {line.map((part, j) =>
              typeof part === "string" ? (
                part.split(" ").map((word, k) => (
                  <span key={`${j}-${k}`} className="whitespace-nowrap">
                    {Array.from(word).map((ch, c) => (
                      <span key={c} data-ch style={{ color: "#b9b8b3" }}>
                        {ch}
                      </span>
                    ))}{" "}
                  </span>
                ))
              ) : (
                <span key={j} aria-hidden className={`inline-grid h-[34px] w-[34px] place-items-center rounded-[10px] text-white shadow-md md:h-[60px] md:w-[60px] md:rounded-2xl ${TONE[part.tone]}`}>
                  <Glyph name={part.glyph} className="h-[18px] w-[18px] md:h-[32px] md:w-[32px]" />
                </span>
              ),
            )}
          </span>
        ))}
      </p>
    </section>
  );
}
