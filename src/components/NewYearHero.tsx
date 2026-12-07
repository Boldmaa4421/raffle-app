// Шинэ жилийн hero: aurora, алтан харвах од, мөнгөн цас, гацуурын мөчир.
// Зөвхөн CSS animation (JS-гүй), байрлалууд тогтмол тул server/client зөрөхгүй.

const GOLD = "#FFD700";

// Тогтмол "санамсаргүй" тоо (render бүрт ижил)
function rnd(i: number) {
  const x = Math.sin(i * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const SNOW = Array.from({ length: 34 }, (_, i) => ({
  left: rnd(i) * 100,
  size: 2 + rnd(i + 100) * 4,
  fall: 9 + rnd(i + 200) * 10,
  delay: -rnd(i + 300) * 18,
  twinkle: 1.4 + rnd(i + 400) * 2.2,
  drift: (rnd(i + 500) - 0.5) * 60,
}));

const STARS = Array.from({ length: 5 }, (_, i) => ({
  top: 4 + rnd(i + 600) * 45,
  left: 20 + rnd(i + 700) * 75,
  delay: i * 2.3 + rnd(i + 800) * 1.5,
  dur: 6 + rnd(i + 900) * 4,
}));

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  top: rnd(i + 1000) * 90,
  left: rnd(i + 1100) * 100,
  delay: -rnd(i + 1200) * 3,
  dur: 2 + rnd(i + 1300) * 2.5,
}));

function FirBranch({ flip = false }: { flip?: boolean }) {
  // Гол иш + хоёр талдаа шилмүүс
  const needles = Array.from({ length: 16 }, (_, i) => {
    const t = i / 15;
    const x = 10 + t * 150;
    const y = 8 + t * 34;
    const len = 26 - t * 12;
    return (
      <g key={i}>
        <line x1={x} y1={y} x2={x - 8} y2={y + len} />
        <line x1={x} y1={y} x2={x + 6} y2={y - len * 0.75} />
      </g>
    );
  });
  return (
    <div className={`ny-branch ${flip ? "ny-branch-right" : "ny-branch-left"}`} aria-hidden>
      <svg viewBox="0 0 180 90" width="100%" height="100%">
        <g stroke="#1f6f4a" strokeWidth="3" strokeLinecap="round">
          {needles}
        </g>
        <g stroke="#2e9e68" strokeWidth="1.6" strokeLinecap="round" opacity="0.9">
          {needles}
        </g>
        <path d="M4 4 Q 90 30 172 48" stroke="#4a3426" strokeWidth="4" fill="none" strokeLinecap="round" />
        {/* Чимэглэл */}
        <line x1="70" y1="22" x2="70" y2="52" stroke={GOLD} strokeWidth="1" opacity="0.7" />
        <circle cx="70" cy="58" r="7" fill={GOLD} className="ny-bauble" />
        <line x1="128" y1="38" x2="128" y2="60" stroke="#c0c8ff" strokeWidth="1" opacity="0.7" />
        <circle cx="128" cy="66" r="6" fill="#7c4dff" className="ny-bauble" style={{ animationDelay: "-1.2s" }} />
      </svg>
    </div>
  );
}

export default function NewYearHero() {
  return (
    <section className="ny-hero relative mt-8 overflow-hidden rounded-3xl border border-white/10 px-6 py-12 sm:px-10 sm:py-16 text-center">
      {/* Aurora */}
      <div className="ny-aurora ny-aurora-1" aria-hidden />
      <div className="ny-aurora ny-aurora-2" aria-hidden />
      <div className="ny-aurora ny-aurora-3" aria-hidden />

      {/* Гялалзах цэгүүд */}
      {SPARKS.map((s, i) => (
        <span
          key={`sp${i}`}
          className="ny-spark"
          aria-hidden
          style={{ top: `${s.top}%`, left: `${s.left}%`, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
        />
      ))}

      {/* Алтан харвах одод */}
      {STARS.map((s, i) => (
        <span
          key={`st${i}`}
          className="ny-star"
          aria-hidden
          style={{ top: `${s.top}%`, left: `${s.left}%`, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
        />
      ))}

      {/* Мөнгөн цас */}
      {SNOW.map((f, i) => (
        <span
          key={`sn${i}`}
          className="ny-snow"
          aria-hidden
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

      <FirBranch />
      <FirBranch flip />

      {/* Текст */}
      <div className="relative z-10 mx-auto max-w-3xl">
        <div className="ny-shimmer text-sm sm:text-base font-extrabold uppercase tracking-[0.25em]">
          ✦ Шинэ оны мэнд хүргэе ✦
        </div>
        <h1 className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight">
          Шинэ жилд{" "}
          <span className="ny-gold-text">азаа туршаарай</span>
        </h1>
      </div>
    </section>
  );
}
