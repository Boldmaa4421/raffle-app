"use client";

import { useState } from "react";

// Hero доторх "Сугалаа шалгах" хэсэг. Одоо явагдаж буй (ирц дүүрээгүй) сугалаанаас хайна.
// Хайлт нь картын "Код шалгах"-тай ижил /api/check-ийг ашиглана.

type Group = { purchasedAt: string; amount: number; codes: string[] };
type Resp = { ok: boolean; phone: string; codes: number; groups: Group[] };

function formatMNT(n: number) {
  return new Intl.NumberFormat("mn-MN").format(n) + "₮";
}
function prettyCode(code: string) {
  return code.replace(/^[A-Z0-9]+-0*/i, "");
}

export default function HeroCheck({
  raffleId,
  raffleTitle,
  payAccount,
  payBankLabel,
  fbUrl,
}: {
  raffleId: string | null;
  raffleTitle: string | null;
  payAccount: string | null;
  payBankLabel: string | null;
  fbUrl: string | null;
}) {
  const [tab, setTab] = useState<"check" | "contact">("check");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Resp | null>(null);

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setData(null);
    // Идэвхтэй сугалаа байхгүй бол бүх сугалаанаас хайхгүй
    if (!raffleId) {
      setError("Одоогоор явагдаж буй сугалаа алга байна.");
      return;
    }
    const p = phone.trim();
    if (!p) {
      setError("Утасны дугаар оруулна уу");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: p, raffleId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Хайлт амжилтгүй");
      setData(json as Resp);
    } catch (err: any) {
      setError(err?.message || "Алдаа");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-8 w-full max-w-xl">
      {/* Tabs */}
      <div className="mx-auto flex w-full max-w-sm gap-1 rounded-2xl border border-white/10 bg-white/[0.06] p-1.5 backdrop-blur">
        <button
          type="button"
          onClick={() => setTab("check")}
          className={`flex flex-1 items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-xl px-2 min-[360px]:px-4 sm:px-5 py-2.5 text-[13px] min-[360px]:text-sm font-extrabold transition ${
            tab === "check"
              ? "bg-gradient-to-b from-[#FFE24D] to-[#FFC800] text-black shadow-[0_8px_24px_rgba(255,215,0,0.35)]"
              : "text-white/70 hover:text-white"
          }`}
        >
          <SearchIcon /> Сугалаа шалгах
        </button>
        <button
          type="button"
          onClick={() => setTab("contact")}
          className={`flex flex-1 items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-xl px-2 min-[360px]:px-4 sm:px-5 py-2.5 text-[13px] min-[360px]:text-sm font-extrabold transition ${
            tab === "contact"
              ? "bg-gradient-to-b from-[#FFE24D] to-[#FFC800] text-black shadow-[0_8px_24px_rgba(255,215,0,0.35)]"
              : "text-white/70 hover:text-white"
          }`}
        >
          <CardIcon /> Холбогдох
        </button>
      </div>

      {tab === "check" ? (
        <>
          <form
            onSubmit={onSearch}
            className="mt-5 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] p-2 pl-4 backdrop-blur focus-within:border-[#FFD700]/50"
          >
            <PhoneIcon />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Утасны дугаар"
              inputMode="tel"
              type="tel"
              autoComplete="tel"
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-[16px] text-white outline-none placeholder:text-white/35"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-b from-[#FFE24D] to-[#FFC800] px-4 sm:px-5 py-3 text-sm font-extrabold text-black shadow-[0_8px_24px_rgba(255,215,0,0.3)] transition hover:brightness-105 disabled:opacity-60"
            >
              <SearchIcon /> {loading ? "..." : "Шалгах"}
            </button>
          </form>
          <p className="mt-2.5 text-xs text-white/45">
            {raffleId
              ? "Гүйлгээний утга дээр бичсэн утасны дугаараа оруулна уу"
              : "Одоогоор явагдаж буй сугалаа алга байна. Сугалааныхаа картын «Код шалгах» товчоор шалгана уу."}
          </p>

          {error && <div className="mt-4 text-sm text-red-300">{error}</div>}

          {data?.ok && (
            <div className="mt-5 text-left">
              <div className="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-zinc-900 p-4 shadow-lg shadow-black/30">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="min-w-0">
                    <div className="text-xs text-white/50">Сугалаа</div>
                    <div className="font-extrabold text-white">{raffleTitle ?? "Сугалаа"}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs text-white/50">Утас</div>
                    <div className="font-bold text-white/90">{data.phone}</div>
                  </div>
                </div>

                {data.groups.length === 0 ? (
                  <div className="mt-3 text-sm text-white/75">
                    Энэ сугалаанд энэ дугаараар худалдан авалт олдсонгүй.
                  </div>
                ) : (
                  <>
                    <div className="mt-3 text-sm text-white/75">
                      Таны авсан нийт сугалаа: <b className="text-lg text-white">{data.codes}</b>
                    </div>
                    <div className="mt-3 text-sm font-bold text-amber-200">Сугалаанд оролцох кодууд:</div>
                    <div className="mt-2 space-y-3">
                      {data.groups.map((g, i) => (
                        <div key={i}>
                          <div className="flex items-center justify-between text-xs text-white/50">
                            <span>
                              {new Date(g.purchasedAt).toLocaleString("mn-MN", { timeZone: "Asia/Ulaanbaatar" })}
                            </span>
                            <span className="font-bold text-emerald-300">{formatMNT(g.amount)}</span>
                          </div>
                          <div className="mt-1.5 grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {g.codes.map((c) => (
                              <span
                                key={c}
                                title={c}
                                className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-2 py-2 text-base sm:text-lg font-black tracking-wide text-emerald-200 text-center"
                              >
                                {prettyCode(c)}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.06] p-5 text-left backdrop-blur">
          {raffleTitle && <div className="text-xs text-white/50">{raffleTitle}</div>}
          {payAccount ? (
            <div className="mt-1 text-sm text-white/80">
              Данс: <b className="text-[#FFD700]">{payAccount}</b>
              {payBankLabel && <span className="text-white/60"> · IBAN: {payBankLabel}</span>}
            </div>
          ) : (
            <div className="mt-1 text-sm text-white/70">Дансны мэдээлэл удахгүй нэмэгдэнэ.</div>
          )}
          <div className="mt-2 text-xs text-white/50">Гүйлгээний утга дээр зөвхөн утасны дугаараа бичнэ үү.</div>
          {fbUrl && (
            <a
              href={fbUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-white/10"
            >
              Facebook хуудас →
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}
function CardIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
    </svg>
  );
}
function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0 text-white/40" aria-hidden>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" strokeLinejoin="round" />
    </svg>
  );
}
