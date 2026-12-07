import NewYearCountdown from "./NewYearCountdown";
import HeroCheck from "./HeroCheck";
import { DecoTree } from "./NewYearDecor";

type CurrentRaffle = {
  id: string;
  title: string | null;
  payAccount: string | null;
  payBankLabel: string | null;
  fbUrl: string | null;
} | null;

// Шинэ жилийн hero: хоёр талд гацуур мод, мэндчилгээ, 2027 хүртэлх тоолуур, сугалаа шалгах
export default function NewYearHero({ current }: { current: CurrentRaffle }) {
  return (
    <section className="ny-hero relative mt-3 sm:mt-4 text-center">
      <DecoTree className="ny-tree ny-tree-left" />
      <DecoTree className="ny-tree ny-tree-right" />

      <div className="relative z-10 mx-auto max-w-4xl px-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD700]/25 bg-[#1a237e]/40 px-4 py-1.5 backdrop-blur">
          <span className="ny-shimmer whitespace-nowrap text-[10px] min-[360px]:text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em] min-[360px]:tracking-[0.18em] sm:tracking-[0.22em]">
            ✦ Шинэ оны мэнд хүргэе ✦
          </span>
        </div>

        <h1 className="mt-5 font-black tracking-tight">
          <span className="block text-[2.3rem] leading-[1.1] sm:text-5xl xl:text-6xl">
            Шинэ Оноо
          </span>
          <span className="mt-1 block text-[1.55rem] leading-[1.2] sm:text-3xl md:text-4xl xl:text-5xl sm:whitespace-nowrap">
            {/* Компьютер: "Шинэ Машинтай угтацгаая 🚗🐎" */}
            <span className="hidden sm:inline">
              <span className="ny-gold-text">Шинэ Машинтай угтацгаая</span>{" "}
              <span className="whitespace-nowrap">🚗🐎</span>
            </span>
            {/* Утас: "Шинэ Машинтай" / "🚗 угтацгаая 🐎" */}
            <span className="sm:hidden">
              <span className="ny-gold-text">Шинэ Машинтай</span>
              <span className="block whitespace-nowrap">
                🚗 <span className="ny-gold-text">угтацгаая</span> 🐎
              </span>
            </span>
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-white/65">2027 он хүртэл үлдсэн хугацаа</p>

        <NewYearCountdown />

        <HeroCheck
          raffleId={current?.id ?? null}
          raffleTitle={current?.title ?? null}
          payAccount={current?.payAccount ?? null}
          payBankLabel={current?.payBankLabel ?? null}
          fbUrl={current?.fbUrl ?? null}
        />
      </div>
    </section>
  );
}
