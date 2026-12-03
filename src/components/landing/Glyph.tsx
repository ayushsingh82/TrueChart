// Small line icons used across the landing (chart kinds, oracle, eye, code...).
const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export type GlyphName =
  | "bars" | "line" | "pie" | "axis" | "check" | "warn" | "code" | "eye" | "seed" | "gate" | "flask" | "scale" | "coin" | "clock" | "refund" | "ban" | "repeat" | "lock";

export function Glyph({ name, className = "h-5 w-5" }: { name: GlyphName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {name === "bars" && <path d="M5 20v-7m5 7V8m5 12v-5m5 5V5M3 20.5h18" {...P} />}
      {name === "line" && <path d="M3.5 17.5 9 12l3.5 3.5 8-8M15.5 7.5h5v5" {...P} />}
      {name === "pie" && (<><path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z" {...P} /><path d="M15 2.8A8.5 8.5 0 0 1 21.2 9H15z" {...P} /></>)}
      {name === "axis" && (<><path d="M4 3.5v17h16.5" {...P} /><path d="M4 9h3M4 14h3" {...P} /><path d="m10 16 3-4 3 2 4-6" {...P} /></>)}
      {name === "check" && <path d="m4.5 12.5 4.5 4.5 10.5-11" {...P} />}
      {name === "warn" && (<><path d="M12 3.5 21.5 20h-19z" {...P} /><path d="M12 10v4.5M12 17.2h.01" {...P} /></>)}
      {name === "code" && <path d="m8.5 7-5 5 5 5m7-10 5 5-5 5M13.5 4.5l-3 15" {...P} />}
      {name === "eye" && (<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" {...P} /><circle cx="12" cy="12" r="2.6" {...P} /></>)}
      {name === "seed" && (<><path d="M12 20.5V11" {...P} /><path d="M12 11C12 7 9 4.5 4.5 4.5 4.5 9 7.5 11 12 11zM12 13.5c0-3.5 2.5-6 7.5-6 0 4-2.5 6-7.5 6z" {...P} /></>)}
      {name === "gate" && (<><path d="M3.5 5h17l-6.5 8v6l-4 1.5V13z" {...P} /></>)}
      {name === "flask" && (<><path d="M9.5 3.5h5M10.5 3.5v6L4.8 18.6a1.3 1.3 0 0 0 1.1 1.9h12.2a1.3 1.3 0 0 0 1.1-1.9L13.5 9.5v-6" {...P} /><path d="M7.5 14.5h9" {...P} /></>)}
      {name === "scale" && (<><path d="M12 4v16.5M7 20.5h10M5 7.5h14M12 4.5 5 7.5l-2.5 6a3 3 0 0 0 5 0L5 7.5M19 7.5l-2.5 6a3 3 0 0 0 5 0L19 7.5" {...P} /></>)}
      {name === "coin" && (<><circle cx="12" cy="12" r="8.5" {...P} /><path d="M9 8.5h6M9 11.5h6M10.5 8.5c2.5 0 3 3 0 3h-1.5l5 5" {...P} /></>)}
      {name === "clock" && (<><circle cx="12" cy="12" r="8.5" {...P} /><path d="M12 7.5V12l3 2" {...P} /></>)}
      {name === "refund" && (<><path d="M4.5 9.5h11a4.5 4.5 0 0 1 0 9H9" {...P} /><path d="m8 5.5-4 4 4 4" {...P} /></>)}
      {name === "ban" && (<><circle cx="12" cy="12" r="8.5" {...P} /><path d="m6 6 12 12" {...P} /></>)}
      {name === "repeat" && (<><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20l-3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4l3 3" {...P} /></>)}
      {name === "lock" && (<><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" {...P} /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" {...P} /></>)}
    </svg>
  );
}
