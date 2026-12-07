"use client";

import { useEffect, useState } from "react";

// 2027-01-01 00:00 Улаанбаатарын цагаар (UTC+8)
const TARGET = Date.UTC(2026, 11, 31, 16, 0, 0);

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

export default function NewYearCountdown() {
  // Server дээр "--" харуулаад, browser дээр бодит цагаар тоолно (hydration зөрөхгүй)
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (now !== null && now >= TARGET) {
    return (
      <div className="ny-shimmer mt-6 text-2xl sm:text-3xl font-black">
        🎉 Шинэ оны мэнд хүргэе! 🎉
      </div>
    );
  }

  const p = now === null ? null : parts(TARGET - now);
  const items: Array<[string, number | undefined]> = [
    ["өдөр", p?.d],
    ["цаг", p?.h],
    ["минут", p?.m],
    ["секунд", p?.s],
  ];

  return (
    <div className="mt-6 flex items-start justify-center gap-1.5 sm:gap-3" role="timer" aria-label="2027 он хүртэл үлдсэн хугацаа">
      {items.map(([label, v], i) => (
        <div key={label} className="flex items-start gap-1.5 sm:gap-3">
          <div className="flex flex-col items-center">
            <div className="ny-count-box">
              <span key={v ?? "x"} className="ny-count-num">
                {v === undefined ? "--" : String(v).padStart(2, "0")}
              </span>
            </div>
            <div className="mt-1.5 text-[11px] sm:text-xs font-semibold text-white/55">{label}</div>
          </div>
          {i < items.length - 1 && <div className="ny-count-sep" aria-hidden>:</div>}
        </div>
      ))}
    </div>
  );
}
