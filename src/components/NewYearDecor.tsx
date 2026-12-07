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

/* ---------------- Чимэглэлтэй жижиг гацуур мод ---------------- */
const LIGHTS: Array<[number, number, string]> = [
  [46, 52, "#ff4d6d"], [60, 57, "#FFD700"], [74, 51, "#4dd0ff"],
  [36, 84, "#b388ff"], [52, 90, "#ff4d6d"], [68, 89, "#7CFF8A"], [84, 81, "#FFD700"],
  [28, 116, "#4dd0ff"], [44, 122, "#FFD700"], [60, 124, "#ff7ad9"], [76, 121, "#ff4d6d"], [92, 113, "#b388ff"],
];
const ORNAMENTS: Array<[number, number, string]> = [
  [52, 70, "#ff4d6d"], [72, 104, "#FFD700"], [40, 104, "#7c4dff"], [84, 66, "#4dd0ff"],
];

export function DecoTree({ className = "", lights = true }: { className?: string; lights?: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden>
      <defs>
        <linearGradient id="nyTreeG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3ddc84" />
          <stop offset="55%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#0d6b34" />
        </linearGradient>
        <radialGradient id="nyStarG" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#fffbe0" />
          <stop offset="60%" stopColor="#FFD700" />
          <stop offset="100%" stopColor="#d4a000" />
        </radialGradient>
      </defs>
      {/* Их бие */}
      <rect x="52" y="124" width="16" height="18" rx="3" fill="#7a4a2a" />
      {/* Давхаргууд */}
      <g fill="url(#nyTreeG)" stroke="url(#nyTreeG)" strokeWidth="7" strokeLinejoin="round">
        <path d="M60 34 L22 124 L98 124 Z" />
        <path d="M60 26 L30 96 L90 96 Z" />
        <path d="M60 20 L38 66 L82 66 Z" />
      </g>
      {/* Цасан хаялга */}
      <g stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.75" fill="none">
        <path d="M41 66 Q50 70 58 66" />
        <path d="M33 96 Q44 101 54 96" />
        <path d="M70 124 Q82 128 95 124" />
      </g>
      {/* Гирлянд */}
      <g stroke="#FFD700" strokeWidth="1.8" fill="none" opacity="0.9">
        <path d="M44 50 Q60 62 78 48" />
        <path d="M34 82 Q56 96 88 78" />
        <path d="M26 112 Q60 130 96 110" />
      </g>
      {/* Бөмбөлөг */}
      {ORNAMENTS.map(([x, y, c], i) => (
        <circle key={`o${i}`} cx={x} cy={y} r="4.6" fill={c} stroke="#ffffff55" strokeWidth="1" />
      ))}
      {/* Анивчих гэрэл */}
      {LIGHTS.map(([x, y, c], i) => (
        <circle
          key={`l${i}`}
          cx={x}
          cy={y}
          r="2.6"
          fill={c}
          className={lights ? "ny-light" : undefined}
          style={lights ? { animationDelay: `${-(i * 0.37) % 1.8}s`, filter: `drop-shadow(0 0 3px ${c})` } : undefined}
        />
      ))}
      {/* Од */}
      <path
        className={lights ? "ny-tree-star" : undefined}
        d="M60 4 L64.2 13.2 L74 14.2 L66.6 20.8 L68.8 30.4 L60 25.4 L51.2 30.4 L53.4 20.8 L46 14.2 L55.8 13.2 Z"
        fill="url(#nyStarG)"
        stroke="#fff3a0"
        strokeWidth="0.8"
      />
    </svg>
  );
}
