import NewYearCountdown from "./NewYearCountdown";
import { FirBranch } from "./NewYearDecor";

// Шинэ жилийн hero: хоёр талд гацуурын мөчир, гялалзах мэндчилгээ, 2027 хүртэлх тоолуур
export default function NewYearHero() {
  return (
    <section className="ny-hero relative mt-4 sm:mt-6 text-center">
      <FirBranch side="left" />
      <FirBranch side="right" />

      <div className="relative z-10 mx-auto max-w-3xl px-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD700]/25 bg-[#1a237e]/40 px-4 py-1.5 backdrop-blur">
          <span className="ny-shimmer whitespace-nowrap text-[10px] min-[360px]:text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em] min-[360px]:tracking-[0.18em] sm:tracking-[0.22em]">
            ✦ Шинэ оны мэнд хүргэе ✦
          </span>
        </div>

        <h1 className="mt-5 text-[2.1rem] leading-[1.08] sm:text-5xl lg:text-6xl font-black tracking-tight">
          Шинэ жилд
          <br />
          <span className="ny-gold-text">азаа туршаарай</span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-white/65">2027 он хүртэл үлдсэн хугацаа</p>

        <NewYearCountdown />
      </div>
    </section>
  );
}
