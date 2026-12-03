"use client";

import { useEffect, useRef } from "react";

// Moves its child up as the page scrolls (depth 0..1). Decorative only.
export function Parallax({
  depth,
  className = "",
  style,
  children,
}: {
  depth: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.min(window.scrollY, 900);
      if (ref.current) ref.current.style.transform = `translate3d(0,${-y * depth * 0.35}px,0) rotate(${y * depth * 0.02}deg)`;
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", on);
    };
  }, [depth]);
  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
