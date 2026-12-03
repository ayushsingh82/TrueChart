// Headline words that rise from behind a mask, one after another.
export function Words({ text, delay = 0.15 }: { text: string; delay?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <span className="lp-word" style={{ animationDelay: `${delay + i * 0.06}s` }}>
            {w}
          </span>
          {i < text.split(" ").length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}
