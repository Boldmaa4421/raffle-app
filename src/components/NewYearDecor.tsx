// Шинэ жилийн чимэглэл: арын дэвсгэр, бүх хуудсаар унах цас, гацуурын мөчир.
// Зөвхөн SVG + CSS, байрлалууд тогтмол (server/client зөрөхгүй).

function rnd(i: number) {
  const x = Math.sin(i * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/* ---------------- Арын минимал дэвсгэр ---------------- */
export function NewYearBackground() {
  return (
    <div className="ny-bg" aria-hidden>
      <div className="ny-aurora ny-aurora-1" />
      <div className="ny-aurora ny-aurora-2" />
      <div className="ny-aurora ny-aurora-3" />
    </div>
  );
}

/* ---------------- Бүх хуудсаар унах цас ---------------- */
const SNOW = Array.from({ length: 46 }, (_, i) => ({
  left: rnd(i) * 100,
  size: 2 + rnd(i + 100) * 3.5,
  fall: 12 + rnd(i + 200) * 14,
  delay: -rnd(i + 300) * 26,
  twinkle: 1.6 + rnd(i + 400) * 2.4,
  drift: (rnd(i + 500) - 0.5) * 80,
}));
const SPARKS = Array.from({ length: 18 }, (_, i) => ({
  top: rnd(i + 1000) * 100,
  left: rnd(i + 1100) * 100,
  delay: -rnd(i + 1200) * 4,
  dur: 2.2 + rnd(i + 1300) * 3,
  gold: i % 3 === 0,
}));
const STARS = Array.from({ length: 4 }, (_, i) => ({
  top: 3 + rnd(i + 600) * 35,
  left: 35 + rnd(i + 700) * 60,
  delay: i * 3.1 + rnd(i + 800) * 2,
  dur: 9 + rnd(i + 900) * 5,
}));

export function SnowLayer() {
  return (
    <div className="ny-snow-layer" aria-hidden>
      {SPARKS.map((s, i) => (
        <span
          key={`sp${i}`}
          className={`ny-spark${s.gold ? " ny-spark-gold" : ""}`}
          style={{ top: `${s.top}%`, left: `${s.left}%`, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
        />
      ))}
      {STARS.map((s, i) => (
        <span
          key={`st${i}`}
          className="ny-star"
          style={{ top: `${s.top}%`, left: `${s.left}%`, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
        />
      ))}
      {SNOW.map((f, i) => (
        <span
          key={`sn${i}`}
          className="ny-snow"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDuration: `${f.fall}s, ${f.twinkle}s`,
              animationDelay: `${f.delay}s, ${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ---------------- Гацуурын мөчир ---------------- */
type P = [number, number];
type Curve = { p0: P; c: P; p2: P; base: number; seed: number };

const qp = (q: Curve, t: number): P => {
  const u = 1 - t;
  return [
    u * u * q.p0[0] + 2 * u * t * q.c[0] + t * t * q.p2[0],
    u * u * q.p0[1] + 2 * u * t * q.c[1] + t * t * q.p2[1],
  ];
};
const qd = (q: Curve, t: number): P => {
  const dx = 2 * (1 - t) * (q.c[0] - q.p0[0]) + 2 * t * (q.p2[0] - q.c[0]);
  const dy = 2 * (1 - t) * (q.c[1] - q.p0[1]) + 2 * t * (q.p2[1] - q.c[1]);
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
};
const rot = ([x, y]: P, a: number): P => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const f1 = (n: number) => n.toFixed(1);

// Гол иш + доош унжсан салаанууд
const MAIN: Curve = { p0: [-12, 6], c: [190, 18], p2: [410, 118], base: 22, seed: 1 };
const TWIGS: Curve[] = [0.2, 0.34, 0.48, 0.62, 0.76, 0.9].map((t, i) => {
  const s = qp(MAIN, t);
  const len = 70 + rnd(i + 40) * 55 - t * 20;
  const ang = 1.0 + rnd(i + 50) * 0.45; // доош-баруун тийш
  const end: P = [s[0] + Math.cos(ang) * len * 0.75, s[1] + Math.sin(ang) * len];
  const ctrl: P = [s[0] + (end[0] - s[0]) * 0.6 + 14, s[1] + (end[1] - s[1]) * 0.35];
  return { p0: s, c: ctrl, p2: end, base: 17 - t * 4, seed: i + 10 };
});
const UP_TWIGS: Curve[] = [0.28, 0.55, 0.8].map((t, i) => {
  const s = qp(MAIN, t);
  const end: P = [s[0] + 55 + i * 6, s[1] - 26 - rnd(i + 70) * 14];
  return { p0: s, c: [s[0] + 30, s[1] - 4], p2: end, base: 13, seed: i + 30 };
});
const ALL = [MAIN, ...TWIGS, ...UP_TWIGS];

function needles(q: Curve, scale: number, jitterSeed: number) {
  const approx = Math.hypot(q.p2[0] - q.p0[0], q.p2[1] - q.p0[1]) * 1.1;
  const n = Math.max(8, Math.round(approx / 4));
  let d = "";
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const [x, y] = qp(q, t);
    const dir = qd(q, t);
    const len = (q.base * (1 - t * 0.55)) * scale * (0.85 + rnd(k * 7 + q.seed * 31 + jitterSeed) * 0.3);
    for (const sgn of [-1, 1]) {
      const a = sgn * (0.75 + rnd(k * 13 + q.seed + jitterSeed) * 0.25);
      const v = rot(dir, a);
      d += `M${f1(x)} ${f1(y)}L${f1(x + v[0] * len)} ${f1(y + v[1] * len)}`;
    }
  }
  return d;
}
const stem = (q: Curve) => `M${f1(q.p0[0])} ${f1(q.p0[1])}Q${f1(q.c[0])} ${f1(q.c[1])} ${f1(q.p2[0])} ${f1(q.p2[1])}`;

const DARK = ALL.map((q) => needles(q, 1, 0)).join("");
const LIGHT = ALL.map((q) => needles(q, 0.78, 5)).join("");
const FROST = ALL.map((q) => needles(q, 0.35, 9)).join("");
const STEMS = ALL.map(stem).join("");

const BAUBLES = [
  { from: qp(TWIGS[0], 0.85), len: 60, r: 13, kind: "gold" },
  { from: qp(TWIGS[2], 0.9), len: 34, r: 10, kind: "silver" },
  { from: qp(TWIGS[3], 0.75), len: 78, r: 12, kind: "gold" },
  { from: qp(TWIGS[4], 0.95), len: 46, r: 10, kind: "purple" },
].map((b, i) => ({ ...b, x: b.from[0], y: b.from[1], delay: -i * 1.3 }));

const VB_W = 430;
const VB_H = 300;

export function FirBranch({ side }: { side: "left" | "right" }) {
  return (
    <div className={`ny-fir ny-fir-${side}`} aria-hidden>
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} width="100%" height="100%" overflow="visible">
        <defs>
          <radialGradient id="nyGold" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff6c2" />
            <stop offset="45%" stopColor="#FFD700" />
            <stop offset="100%" stopColor="#a87b00" />
          </radialGradient>
          <radialGradient id="nySilver" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#cfd8ff" />
            <stop offset="100%" stopColor="#6c76a3" />
          </radialGradient>
          <radialGradient id="nyPurple" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#e3d6ff" />
            <stop offset="50%" stopColor="#7c4dff" />
            <stop offset="100%" stopColor="#3b1f99" />
          </radialGradient>
        </defs>

        <g className="ny-fir-sway">
          <path d={STEMS} stroke="#4b3423" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d={DARK} stroke="#145a37" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d={LIGHT} stroke="#1f8a52" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d={FROST} stroke="#d8f3e6" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.55" />

          {BAUBLES.map((b, i) => (
            <g
              key={i}
              className="ny-bauble-swing"
              style={{ transformOrigin: `${f1(b.x)}px ${f1(b.y)}px`, animationDelay: `${b.delay}s` }}
            >
              <line x1={b.x} y1={b.y} x2={b.x} y2={b.y + b.len} stroke="#e9d9a0" strokeWidth="1" opacity="0.75" />
              <rect x={b.x - 3} y={b.y + b.len - 3} width="6" height="5" rx="1" fill="#c9a400" />
              <circle
                cx={b.x}
                cy={b.y + b.len + b.r}
                r={b.r}
                fill={b.kind === "gold" ? "url(#nyGold)" : b.kind === "silver" ? "url(#nySilver)" : "url(#nyPurple)"}
                className="ny-bauble-glow"
              />
              <ellipse cx={b.x - b.r * 0.35} cy={b.y + b.len + b.r * 0.6} rx={b.r * 0.28} ry={b.r * 0.18} fill="#fff" opacity="0.7" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
