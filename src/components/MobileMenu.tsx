"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// Утсан дээрх 3 зураастай цэс (sm-ээс том дэлгэц дээр харагдахгүй)
export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="sm:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Цэс нээх"
        aria-expanded={open}
        className="grid h-11 w-11 place-items-center rounded-xl border border-white/15 bg-white/5 backdrop-blur active:scale-95 transition"
      >
        <span className="flex w-5 flex-col gap-[5px]">
          <span className="h-0.5 w-full rounded-full bg-white" />
          <span className="h-0.5 w-full rounded-full bg-[#FFD700]" />
          <span className="h-0.5 w-full rounded-full bg-white" />
        </span>
      </button>

      {/* Арын бүдэг давхарга */}
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden
      />

      {/* Хажуугийн цэс */}
      <nav
        className={`fixed right-0 top-0 z-[95] flex h-full w-[78vw] max-w-[300px] flex-col border-l border-white/10 bg-gradient-to-b from-[#1a237e] via-[#0d0b2a] to-[#07070f] p-5 shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Үндсэн цэс"
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between">
          <span className="ny-shimmer text-sm font-extrabold uppercase tracking-[0.18em]">Цэс</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Цэс хаах"
            tabIndex={open ? 0 : -1}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 text-xl text-white"
          >
            ×
          </button>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/winners"
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 font-extrabold text-white active:bg-white/10"
          >
            <span className="text-xl">🏆</span> Азтангууд үзэх
          </Link>
          <a
            href="/#raffles"
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
            className="flex items-center gap-3 rounded-2xl border border-[#FFD700]/30 bg-[#FFD700]/10 px-4 py-4 font-extrabold text-[#FFD700] active:bg-[#FFD700]/20"
          >
            <span className="text-xl">🚗</span> Одоо явагдаж буй сугалаа
          </a>
        </div>

        <div className="mt-auto flex items-center gap-2 text-xs text-white/50">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Шууд шалгах — 24/7
        </div>
      </nav>
    </div>
  );
}
