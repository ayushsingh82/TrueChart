import Link from "next/link";
import { type GlyphName } from "@/components/landing/Glyph";
import { Parallax } from "@/components/landing/Parallax";
import { Words } from "@/components/landing/Words";

export type Summary = {
  generated: number;
  accepted: number;
  gates: number;
  traps: number;
  agents: number;
  attempts: number;
  seeds: number;
};

// Glass coins around the headline: position in % of the hero, size in px.
const COINS: { g: GlyphName; left: string; top: string; size: number; depth: number; blur?: boolean }[] = [
  { g: "bars", left: "8%", top: "26%", size: 104, depth: 0.6 },
  { g: "check", left: "18%", top: "50%", size: 76, depth: 0.9 },
  { g: "eye", left: "3%", top: "46%", size: 48, depth: 0.3, blur: true },
  { g: "line", left: "80%", top: "22%", size: 116, depth: 0.7 },
  { g: "code", left: "75%", top: "52%", size: 84, depth: 1 },
  { g: "axis", left: "90%", top: "42%", size: 54, depth: 0.35, blur: true },
];

// Duotone illustrations for the hero coins: filled shapes with brand gradients,
// richer than the line Glyphs used elsewhere on the page.
function CoinIcon({ name }: { name: GlyphName }) {
  const id = `ci-${name}`;
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4fd88c" />
          <stop offset="1" stopColor="#00873f" />
        </linearGradient>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00a651" stopOpacity="0.45" />
          <stop offset="1" stopColor="#00a651" stopOpacity="0" />
        </linearGradient>
      </defs>
      {name === "bars" && (
        <>
          <rect x="6" y="26" width="7" height="16" rx="2.5" fill="#a8ebc3" />
          <rect x="16" y="16" width="7" height="26" rx="2.5" fill={`url(#${id}-g)`} />
          <rect x="26" y="22" width="7" height="20" rx="2.5" fill="#4fd88c" />
          <rect x="36" y="8" width="7" height="34" rx="2.5" fill={`url(#${id}-g)`} />
          <circle cx="39.5" cy="5" r="2.5" fill="#e08a00" />
        </>
      )}
      {name === "line" && (
        <>
          <path d="M4 36 15 24l8 7 19-19v30H4z" fill={`url(#${id}-a)`} />
          <path d="M4 36 15 24l8 7 19-19" fill="none" stroke="#00873f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="15" cy="24" r="3" fill="#fff" stroke="#00873f" strokeWidth="2.5" />
          <circle cx="23" cy="31" r="3" fill="#fff" stroke="#00873f" strokeWidth="2.5" />
          <circle cx="42" cy="12" r="4" fill="#00a651" stroke="#fff" strokeWidth="2" />
        </>
      )}
      {name === "check" && (
        <>
          <circle cx="24" cy="24" r="19" fill={`url(#${id}-g)`} />
          <circle cx="24" cy="24" r="19" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
          <path d="m15 24.5 6.5 6.5L34 18" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {name === "eye" && (
        <>
          <path d="M4 24S11 12 24 12s20 12 20 12-7 12-20 12S4 24 4 24z" fill="#fff" stroke="#00873f" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="8" fill={`url(#${id}-g)`} />
          <circle cx="24" cy="24" r="3.5" fill="#0d3b22" />
          <circle cx="27" cy="21" r="2" fill="#fff" />
        </>
      )}
      {name === "code" && (
        <>
          <rect x="4" y="8" width="40" height="32" rx="7" fill="#17171a" />
          <circle cx="10" cy="14" r="1.6" fill="#e5484d" />
          <circle cx="15" cy="14" r="1.6" fill="#e08a00" />
          <circle cx="20" cy="14" r="1.6" fill="#4fd88c" />
          <path d="m17 22-5 5 5 5m14-10 5 5-5 5" fill="none" stroke="#4fd88c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m26.5 20-5 14" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {name === "axis" && (
        <>
          <path d="M8 6v34h34" fill="none" stroke="#17171a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m4 22 8-3M4 26l8-3" stroke="#e08a00" strokeWidth="2.5" strokeLinecap="round" />
          <path d="m14 32 8-10 7 5 11-15" fill="none" stroke="#e08a00" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="12" r="3.5" fill="#e08a00" stroke="#fff" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

// Mini UI tiles that drift under the hero. They mirror real dashboard views.
function Tile({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[168px] w-[248px] shrink-0 flex-col justify-between rounded-[24px] bg-white/85 p-4 text-[#17171a] shadow-[0_18px_50px_rgba(0,70,30,0.18)] ring-1 ring-white/70 backdrop-blur-xl md:h-[190px] md:w-[290px] md:p-5">
      {children}
    </div>
  );
}

const K = "text-xs font-semibold uppercase tracking-wider text-[#8e8d88]";

function TileRow({ s }: { s: Summary }) {
  return (
    <>
      <Tile>
        <p className={K}>Task · data trap</p>
        <p className="text-[15px] leading-snug">Add <b className="text-[#00a651]">monthly revenue by region</b>. Read BUSINESS_RULES.md first.</p>
        <div className="flex gap-2"><span className="rounded-full bg-[#e6f7ec] px-2.5 py-1 text-xs font-semibold text-[#00602f]">grouped bar</span><span className="rounded-full bg-[#fdecec] px-2.5 py-1 text-xs font-semibold text-[#c4373b]">null refunds</span></div>
      </Tile>
      <Tile>
        <p className={K}>Code oracle</p>
        <div className="flex items-end gap-1.5" aria-hidden>
          {[62, 80, 55, 92, 70, 86].map((h, i) => (
            <span key={i} className="relative w-full rounded-t-md bg-[#cdeedb]" style={{ height: h * 0.7 }}>
              <span className="absolute inset-x-0 bottom-0 rounded-t-md bg-[#00a651]" style={{ height: `${i === 3 ? 70 : 100}%`, background: i === 3 ? "#e5484d" : undefined }} />
            </span>
          ))}
        </div>
        <p className="text-xs font-semibold text-[#c4373b]">1 of 6 bars ≠ truth · wrote wrong</p>
      </Tile>
      <Tile>
        <p className={K}>Design check</p>
        <svg viewBox="0 0 240 70" className="h-14 w-full" aria-hidden>
          <path d="M8 4v62h228" fill="none" stroke="#c9c8c2" strokeWidth="2" />
          <text x="12" y="12" fontSize="10" fill="#e08a00" fontFamily="system-ui">y starts at 90</text>
          <polyline points="20,20 70,26 120,22 170,60 220,58" fill="none" stroke="#e08a00" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="self-start rounded-full bg-[#fff3df] px-3 py-1.5 text-xs font-semibold text-[#b26d00]">Designed misleadingly</span>
      </Tile>
      <Tile>
        <p className={K}>Reading oracle</p>
        <p className="text-[15px] leading-snug">“Which region was highest in May?”</p>
        <div className="flex flex-col gap-1 text-xs font-semibold">
          <span className="text-[#3e63dd]">Vision model: South</span>
          <span className="text-[#00602f]">Dataset truth: North</span>
        </div>
      </Tile>
      <Tile>
        <p className={K}>Validation funnel</p>
        <p className="text-3xl font-semibold tracking-tight">{s.accepted}<span className="text-lg text-[#8e8d88]">/{s.generated} kept</span></p>
        <div className="flex h-2 overflow-hidden rounded-full bg-[#eee]"><span className="bg-[#00a651]" style={{ width: `${(s.accepted / Math.max(1, s.generated)) * 100}%` }} /></div>
      </Tile>
      <Tile>
        <p className={K}>Same seed, same task</p>
        <p className="font-mono text-[13px] leading-snug text-[#55544f]">seed 42 → sha256 42a9e8…<br />seed 42 → sha256 42a9e8…</p>
        <span className="self-start rounded-full bg-[#e6f7ec] px-3 py-1.5 text-xs font-semibold text-[#00602f]">Hash match</span>
      </Tile>
    </>
  );
}

export function Hero({ s }: { s: Summary }) {
  return (
    <section id="top" className="relative isolate flex min-h-[760px] flex-col overflow-x-clip md:h-[100svh] md:max-h-[1000px] md:min-h-[600px]">
      {/* Sky: deep green fading to the page white, with soft clouds. */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#00602f_0%,#00a651_28%,#4fd88c_58%,#cdf3dc_80%,#fdfdfc_96%)]" />
      <div aria-hidden className="absolute -left-[10%] top-[34%] -z-10 h-40 w-[55%] rounded-full bg-white/35 blur-3xl" />
      <div aria-hidden className="absolute -right-[8%] top-[22%] -z-10 h-48 w-[50%] rounded-full bg-white/30 blur-3xl" />
      <div aria-hidden className="absolute inset-x-0 bottom-[8%] -z-10 h-56 bg-white/40 blur-3xl" />

      {COINS.map((c) => (
        <Parallax key={c.g} depth={c.depth} className="absolute -z-10 max-md:hidden" style={{ left: c.left, top: c.top }}>
          <div className="lp-pop" style={{ animationDelay: `${0.3 + c.depth * 0.3}s` }}>
            <div
              className={`lp-bob group relative grid place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.75),rgba(255,255,255,0.28)_45%,rgba(255,255,255,0.12)_100%)] text-[#00602f] shadow-[0_18px_45px_rgba(0,70,30,0.28),inset_0_2px_0_rgba(255,255,255,0.9),inset_0_-6px_14px_rgba(0,96,47,0.12)] ring-1 ring-white/70 backdrop-blur-xl ${c.blur ? "opacity-80 blur-[1.5px]" : ""}`}
              style={{ width: c.size, height: c.size, animationDelay: `${(c.size % 7) * 0.2}s` }}
            >
              <span aria-hidden className="absolute inset-[7%] rounded-full ring-1 ring-white/60" />
              <span aria-hidden className="absolute left-[18%] top-[10%] h-[22%] w-[38%] -rotate-12 rounded-full bg-white/70 blur-[3px]" />
              <span
                style={{ width: c.size * 0.56, height: c.size * 0.56 }}
                className="relative block [filter:drop-shadow(0_3px_6px_rgba(0,70,30,0.25))]"
              >
                <CoinIcon name={c.g} />
              </span>
            </div>
          </div>
        </Parallax>
      ))}

      <div className="mx-auto flex max-w-[960px] flex-col items-center gap-5 px-4 pt-[130px] text-center md:pt-[clamp(96px,16vh,150px)]">
        <p className="lp-rise rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white ring-1 ring-white/30 backdrop-blur" style={{ animationDelay: "0.1s" }}>
          Coding + Visual task factory
        </p>
        <h1 className="text-[46px] font-light leading-[1.04] tracking-[-1.8px] text-[#fafaf9] md:text-[clamp(52px,min(6vw,9vh),80px)] md:tracking-[-2.8px]">
          <Words text="Charts that pass tests" /> <br />
          <span className="font-extralight italic text-white/75"><Words text="can still lie." delay={0.35} /></span>
        </h1>
        <p className="lp-rise max-w-[640px] text-balance text-[17px] font-light leading-[1.65] tracking-[-0.1px] text-white [text-shadow:0_1px_14px_rgba(0,50,20,0.35)] md:text-[20px]" style={{ animationDelay: "0.55s" }}>
          TrueChart generates chart tasks with hidden traps, lets AI agents build them, checks every number against
          seeded ground truth, and tells you where the truth leaked: the code, the design, or the reading.
        </p>
        <div className="lp-rise flex flex-wrap justify-center gap-3 pt-2" style={{ animationDelay: "0.7s" }}>
          <Link href="/dashboard" className="rounded-full bg-white px-7 py-3.5 text-[15px] font-semibold text-[#17171a] shadow-[0_10px_30px_rgba(0,60,20,0.25)] transition-transform hover:-translate-y-0.5">
            Open the dashboard
          </Link>
          <a href="#how" className="rounded-full bg-white/45 px-7 py-3.5 text-[15px] font-semibold text-[#17171a] ring-1 ring-white/60 backdrop-blur transition-colors hover:bg-white/65">
            See how it works
          </a>
        </div>
      </div>

      <div className="lp-carousel lp-rise mt-auto overflow-hidden pt-8 [mask-image:linear-gradient(180deg,#000_70%,transparent)] md:pt-4" style={{ animationDelay: "0.9s" }} aria-hidden>
        <div className="lp-drift flex w-max gap-4 pb-6 pl-4">
          <TileRow s={s} />
          <TileRow s={s} />
        </div>
      </div>
    </section>
  );
}
