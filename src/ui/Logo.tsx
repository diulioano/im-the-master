/** O nome recortado letra por letra e colado meio torto. */
const COLORS = ["#e23b3b", "#2f6fde", "#f2c230", "#43a047", "#f08a24", "#7a4fd0"];
const TILT = [-5, 3, -2, 4, -3, 2, -4, 5, -2, 3];

function Letters({ text, from, size }: { text: string; from: number; size: number }) {
  return (
    <span className="flex" aria-hidden>
      {[...text].map((ch, i) =>
        ch === " " ? (
          <span key={i} style={{ width: size * 0.2 }} />
        ) : (
          <span
            key={i}
            style={{
              fontSize: size,
              lineHeight: 0.92,
              color: COLORS[(i + from) % COLORS.length],
              WebkitTextStroke: `${size * 0.13}px #fbfcff`,
              paintOrder: "stroke fill",
              rotate: `${TILT[(i + from) % TILT.length]}deg`,
              translate: `0 ${((i * 7 + from) % 5) - 2}px`,
              marginInline: size * 0.018,
              filter: "drop-shadow(0 2px 1px rgb(3 40 36 / 0.45))",
            }}
          >
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

export function Logo({ size = 92, inline }: { size?: number; inline?: boolean }) {
  return (
    <span role="img" aria-label="I'm the Master" className={`font-title flex font-black ${inline ? "items-end gap-1.5" : "flex-col items-start"}`}>
      <Letters text="I'm the" from={1} size={inline ? size : size * 0.62} />
      <Letters text="Master" from={3} size={size} />
    </span>
  );
}
