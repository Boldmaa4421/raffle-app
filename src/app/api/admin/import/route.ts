import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPurchaseSms } from "@/lib/sendPurchaseSms";
import { normalizePhoneE164, phoneKeyFromDigits } from "@/lib/phone";
import crypto from "crypto";
import * as XLSX from "xlsx";

type Body = {
  raffleId: string;
  sourceFile?: string;
  rows: Array<{ purchasedAt?: any; amount?: any; phone?: any }>;
};

const MAX_QTY = 500;
const MAX_PAID_MULTIPLIER = 500; // 1 хүн 500-аас их сугалаа авахгүй гэж үзнэ

function isClearlyNotPurchase(paid: number, ticketPrice: number) {
  return paid >= ticketPrice * (MAX_PAID_MULTIPLIER + 1);
}

// ---------- helpers ----------
function toInt(raw: any) {
  const n = Number(String(raw ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function pad6(n: number) {
  return String(n).padStart(6, "0");
}

function normalizeCell(raw: any) {
  return String(raw ?? "")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Excel serial-ийг LOCAL date-р үүсгэнэ
// date-only утгуудыг 12:00 цагтай болгож хадгална (timezone-оос болж +/-1 өдөр болохоос хамгаална)
function dateFromMNParts(y: number, m: number, d: number, H = 0, M = 0, S = 0) {
  return new Date(Date.UTC(y, m - 1, d, H - 8, M, S)); // Asia/Ulaanbaatar = UTC+8
}

export function parseDate(raw: any): Date | null {
  if (raw == null || raw === "") return null;

  // Excel serial
  if (typeof raw === "number") {
    const dc = XLSX.SSF.parse_date_code(raw);
    if (!dc) return null;

    const d = dateFromMNParts(
      dc.y,
      dc.m,
      dc.d,
      dc.H || 0,
      dc.M || 0,
      Math.floor(dc.S || 0)
    );
    return isNaN(d.getTime()) ? null : d;
  }

  // Date object (аль хэдийн instant болсон тул шууд буцаана)
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;

  // String
  if (typeof raw === "string") {
    const s = raw.trim();
    if (!s) return null;

    // YYYY-MM-DD
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return dateFromMNParts(+m[1], +m[2], +m[3], 0, 0, 0);

    // YYYY-MM-DD HH:mm(:ss)
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m) return dateFromMNParts(+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0));

    // YYYY/MM/DD HH:mm(:ss) гэх мэт
    m = s.match(/^(\d{4})[\/.](\d{1,2})[\/.](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (m) return dateFromMNParts(+m[1], +m[2], +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));

    // "new Date(s)"-г аль болох хэрэглэхгүй (UTC/local ялгаа гаргадаг)
    return null;
  }

  return null;
}


// Нэг гүйлгээг ялгах түлхүүр: утас + гүйлгээний цаг + төлсөн дүн
function txKey(phoneE164: string, at: Date, paid: number) {
  return `${phoneE164}|${at.toISOString()}|${paid}`;
}

function sha1(input: string) {
  return crypto.createHash("sha1").update(input).digest("hex");
}

// ✅ Данс/банк мөр мөн үү?
function looksLikeBankAccount(text: string) {
  const s = normalizeCell(text).toLowerCase();
  if (!s) return false;

  if (
    s.includes("данс") ||
    s.includes("account") ||
    s.includes("iban") ||
    s.includes("банк")
  )
    return true;

  const chunks = s.match(/\d+/g) ?? [];
  const hasLong = chunks.some((c) => c.length >= 10);
  const hasPhone8 = chunks.some((c) => c.length === 8);

  // 10+ оронтой тоо байгаад 8 оронтой утас огт байхгүй бол данс гэж үзнэ
  if (hasLong && !hasPhone8) return true;

  return false;
}

// ✅ Foreign hint: +..., 00..., эсвэл "7xxxxxxxxxx" (ОХУ)
function hasForeignPhoneHint(text: string) {
  const s = normalizeCell(text);

  // +7..., +86..., +82... гэх мэт (space/dash байж болно)
  if (/\+\s*[\d\s-]{8,20}/.test(s)) return true;

  // 00... олон улсын (0086..., 007..., 0082...) (space/dash байж болно)
  if (/00[\d\s-]{8,20}/.test(s)) return true;

  // ОХУ-ын нийтлэг формат: "7 900 658 2795" -> digits = 79006582795
  const digits = s.replace(/\D/g, "");
  if (/^7\d{10}$/.test(digits)) return true;

  return false;
}

const ATM_NO_PHONE = "утас олдсонгүй (ATM)";

/**
 * ✅ Утас parse (Монгол + гадаад)
 * - Монгол: 8 оронтой (space, dash, text байж болно) -> normalizePhoneE164
 * - Гадаад: зөвхөн hint-тэй үед ( +... / 00... / 7xxxxxxxxxx )
 */
function parsePhone(raw: any): {
  ok: boolean;
  phoneE164?: string;
  phoneRaw: string;
  reason?: string;
} {
  const original = normalizeCell(raw);

  if (!original) return { ok: false, phoneRaw: "", reason: "хоосон" };
  if (!/\d/.test(original)) return { ok: false, phoneRaw: original, reason: "дан текст" };

  // ATM шилжүүлэг: "TRF=0082...-****XX2669-ATM1023>Orkhon 80805279"
  // ">"-ийн өмнөх тоонууд утас БИШ. Зөвхөн ард нь байгаа эхний 8 оронтой MN дугаарыг авна.
  if (/TRF=/i.test(original) && original.includes(">")) {
    const after = original.slice(original.indexOf(">") + 1);
    const m = after.match(/(?<!\d)[6-9]\d{7}(?!\d)/);
    if (!m) return { ok: false, phoneRaw: original, reason: ATM_NO_PHONE };
    return { ok: true, phoneE164: phoneKeyFromDigits(m[0]), phoneRaw: original };
  }

  // Гадаад дугаар: утга бүхэлдээ ганц дугаар (цифр + зай/зураас/хаалт), 10–15 цифртэй бол
  // ЯГ БАЙГААГААР нь хадгална (+1 гэх мэт юу ч залгахгүй, дотроос нь MN дугаар таслахгүй).
  // Ж: "367 267-3526" -> +3672673526. Сайтын хайлттай ижил түлхүүр (phoneKeyFromDigits).
  // +/00-ээр эхэлсэн, эсвэл дотор нь тусдаа 8 оронтой MN дугаар байвал хуучин логикоор.
  if (/^[\d\s\-()]+$/.test(original) && !/(?<!\d)[5-9]\d{7}(?!\d)/.test(original)) {
    const d = original.replace(/\D/g, "");
    if (d.length >= 10 && d.length <= 15 && !d.startsWith("00")) {
      return { ok: true, phoneE164: phoneKeyFromDigits(d), phoneRaw: original };
    }
  }

  // Зайтай бичсэн дугаар: "88 61 7682", "8929 1443" (зөвхөн цифр + зай, нийт 8 цифр)
  if (/^[\d ]+$/.test(original)) {
    const d = original.replace(/ /g, "");
    if (d.length === 8) return { ok: true, phoneE164: phoneKeyFromDigits(d), phoneRaw: original };
  }

  // 0) Огноо/цагийг урьдчилж цэвэрлэнэ (андуурал багасгана)
  const s = original
    .replace(/\b20\d{2}[-/]\d{1,2}[-/]\d{1,2}(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?\b/g, " ")
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, " ")
    .trim();

  if (!/\d/.test(s)) return { ok: false, phoneRaw: original, reason: "огноо/цаг мөр" };

  type Cand = { e164: string; idx: number };
  const cands: Cand[] = [];

  const push = (e164: string, idx: number) => {
    cands.push({ e164, idx });
  };

  const digitsOnly = (x: string) => x.replace(/\D/g, "");

  // --------------------------------
  // 1) +E164 (space/dash/() зөвшөөрнө) — олон match байж болно
  // --------------------------------
  {
    const rePlus = /\+\s*[\d\s\-()]{7,40}\d/g;
    let m: RegExpExecArray | null;
    while ((m = rePlus.exec(s))) {
      const digits = digitsOnly(m[0]);
      if (/^\d{8,15}$/.test(digits)) {
        push(`+${digits}`, m.index);
      }
    }
  }

  // --------------------------------
  // 2) 00E164 (0086..., 007..., 0082...) — тасархай зөвшөөрнө
  // --------------------------------
  {
    const re00 = /00\s*[\d\s\-()]{7,40}\d/g;
    let m: RegExpExecArray | null;
    while ((m = re00.exec(s))) {
      const all = digitsOnly(m[0]);
      if (all.startsWith("00")) {
        const digits = all.slice(2);
        if (/^\d{8,15}$/.test(digits)) {
          push(`+${digits}`, m.index);
        }
      }
    }
  }

  // --------------------------------
  // 3) 01... / 04... гадаад дугаар — дундуур ямар ч тэмдэг байж болно
  //    Ж: 01 0955 63262, 04-0556-9616, 01095563262 Korea
  // --------------------------------
  {
    // 0[14] + нийтдээ 9..15 цифр (01/04-өө оруулна)
    const re014Loose = /0[14](?:\D*\d){7,14}/g;
    let m: RegExpExecArray | null;
    while ((m = re014Loose.exec(s))) {
      const d = digitsOnly(m[0]);
      if ((d.startsWith("01") || d.startsWith("04")) && /^\d{9,15}$/.test(d)) {
        push(`+${d}`, m.index);
      }
    }
  }

  // --------------------------------
  // 4) MN 8-digit — дундуур тэмдэг/зай/үсэг наалдсан ч нийлүүлж олно
  //    Ж: MM:99113164..., 9965-5487, 88 526478, 881 514 39, az99948656
  // --------------------------------
  {
    // a) яг 8 цифр тасархайгүй байвал (хамгийн найдвартай)
    const reExact8 = /\d{8}/g;
    let m: RegExpExecArray | null;
    while ((m = reExact8.exec(s))) {
      const d = m[0];
      if (/^[5-9]\d{7}$/.test(d)) {
        const e = normalizePhoneE164(d);
        if (e) push(e, m.index);
      }
    }

    // b) тасархай MN: эхний цифр 5-9, дараагийн 7 цифрийн хооронд 0..6 тэмдэг зөвшөөрнө
    //    (хэт холоос нийлүүлж андуурахаас хамгаалж 6 гэж хязгаарлав)
    //    Өмнө нь болон ард нь цифр наалдсан байвал авахгүй ("PRADO 150 8975..." -> 50897569,
    //    "8547784.85057481" -> 85477848 гэх мэт өөр тооноос таслахаас хамгаална)
    const reLooseMN = /(?<!\d)[5-9](?:\D{0,6}\d){7}(?!\d)/g;
    while ((m = reLooseMN.exec(s))) {
      const d = digitsOnly(m[0]);
      if (d.length === 8 && /^[5-9]\d{7}$/.test(d)) {
        const e = normalizePhoneE164(d);
        if (e) push(e, m.index);
      }
    }
  }

  // --------------------------------
  // 5) ОХУ маягийн "7 900 658 2795" (digits = 7 + 10)
  // --------------------------------
  {
    const dAll = digitsOnly(s);
    if (/^7\d{10}$/.test(dAll)) {
      push(`+${dAll}`, s.indexOf("7"));
    }
  }

  // Дээрх загварт таарсан утас байхгүй бол: мөрөн дэх ЭХНИЙ тоог (хэдэн ч оронтой,
  // дундуур нь зай/зураас/цэг байж болно) утас гэж авна. Данс/банкны мөрийг алгасна.
  if (cands.length === 0) {
    if (looksLikeBankAccount(original)) {
      return { ok: false, phoneRaw: original, reason: "данс/банк/тайлбар мөр" };
    }
    const m = s.match(/\d(?:[\s\-().]*\d)*/);
    const d = m ? digitsOnly(m[0]) : "";
    if (!d) return { ok: false, phoneRaw: original, reason: "утас олдсонгүй" };
    return { ok: true, phoneE164: phoneKeyFromDigits(d), phoneRaw: original };
  }

  // Нэг мөрөнд 2+ утас байвал ЭХНИЙХ
  cands.sort((a, b) => a.idx - b.idx);
  return { ok: true, phoneE164: cands[0].e164, phoneRaw: original };
}

type Group = {
  startRow: number;
  purchasedAt: Date;
  phoneRaw: string;
  phoneE164: string;
  paid: number;
  qty: number;
  amount: number;
  diff: number; // paid - amount (>=0)
};

async function runPool<T>(items: T[], limit: number, fn: (x: T) => Promise<any>) {
  const ret: Promise<any>[] = [];
  const executing = new Set<Promise<any>>();
  for (const it of items) {
    const p = Promise.resolve().then(() => fn(it));
    ret.push(p);
    executing.add(p);
    const clean = () => executing.delete(p);
    p.then(clean).catch(clean);
    if (executing.size >= limit) await Promise.race(executing);
  }
  return Promise.allSettled(ret);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Body;

    const raffleId = (body.raffleId || "").trim();
    const sourceFile = (body.sourceFile || "excel").trim();
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (!raffleId) return NextResponse.json({ error: "raffleId шаардлагатай" }, { status: 400 });
    if (rows.length === 0) return NextResponse.json({ error: "rows хоосон" }, { status: 400 });

    const raffle = await prisma.raffle.findUnique({
      where: { id: raffleId },
      select: { id: true, ticketPrice: true },
    });
    if (!raffle) return NextResponse.json({ error: "Сугалаа олдсонгүй" }, { status: 404 });

    const ticketPrice = raffle.ticketPrice;
    if (!ticketPrice || ticketPrice <= 0)
      return NextResponse.json({ error: "ticketPrice буруу" }, { status: 400 });

    const skipped: Array<{
      row: number;
      reason: string;
      phoneRaw?: string;
      paid?: number;
      qty?: number;
      diff?: number;
      ticketPrice?: number;
      raw?: any;
    }> = [];

    const groups: Group[] = [];

    let lastDate: Date | null = null;
    let current: Group | null = null;

    for (let i = 0; i < rows.length; i++) {
      const excelRow = i + 2;
      const raw = rows[i];

      const purchasedAt = parseDate((raw as any)?.purchasedAt);
      const paid = toInt((raw as any)?.amount);
      const phoneCell = (raw as any)?.phone;
      const phoneText = normalizeCell(phoneCell);

      if (purchasedAt) lastDate = purchasedAt;
      const effectiveDate = purchasedAt ?? lastDate;

      if (!effectiveDate) {
        skipped.push({
          row: excelRow,
          reason: "огноо олдсонгүй",
          phoneRaw: phoneText,
          paid,
          ticketPrice,
          raw,
        });
        current = null;
        continue;
      }

      // ✅ Банк/данс/тайлбар мөрийг SKIP (гэхдээ +/00/7xxxxxxxxxx байвал зөвшөөрнө)
     // ✅ phone parse (эхний дугаар л хэрэгтэй)
const parsed = parsePhone(phoneCell);

// ✅ УТАС ОЛДСОНГҮЙ БОЛ — зөвхөн энэ үед bank/тайлбар гэдгийг ялгаад skip хийнэ
if (!parsed.ok || !parsed.phoneE164) {
  if (parsed.reason !== ATM_NO_PHONE && looksLikeBankAccount(phoneText)) {
    skipped.push({
      row: excelRow,
      reason: "данс/банк/тайлбар мөр",
      phoneRaw: phoneText,
      paid,
      ticketPrice,
    });
  } else {
    skipped.push({
      row: excelRow,
      reason: parsed.reason ?? "утас олдсонгүй",
      phoneRaw: parsed.phoneRaw,
      paid,
      ticketPrice,
    });
  }
  current = null;
  continue;
}

// ✅ эндээс цааш parsed.ok=true, parsed.phoneE164 заавал байна
// --- CASE 1: утас олдсон мөр ---
// (таны одоогийн paid/qty шалгалт, group үүсгэх код яг хэвээрээ үргэлжилнэ)





      // ✅ CASE 1: утас олдсон мөр
      if (parsed.ok && parsed.phoneE164) {
        if (paid <= 0) {
          skipped.push({
            row: excelRow,
            reason: "дүнгүй мөр (bank export / purchase биш)",
            phoneRaw: parsed.phoneRaw,
            paid,
            ticketPrice,
            raw,
          });
          current = null;
          continue;
        }

        if (isClearlyNotPurchase(paid, ticketPrice)) {
          skipped.push({
            row: excelRow,
            reason: `purchase биш (хэт их дүн: > ${MAX_PAID_MULTIPLIER}ш)`,
            phoneRaw: parsed.phoneRaw,
            paid,
            ticketPrice,
            raw,
          });
          current = null;
          continue;
        }

        if (paid < ticketPrice) {
          skipped.push({
            row: excelRow,
            reason: "дутуу төлсөн",
            phoneRaw: parsed.phoneRaw,
            paid,
            ticketPrice,
            raw,
          });
          current = null;
          continue;
        }

        const qty = Math.floor(paid / ticketPrice);
        if (!Number.isFinite(qty) || qty <= 0 || qty > MAX_QTY) {
          skipped.push({
            row: excelRow,
            reason: `qty буруу (1-${MAX_QTY})`,
            phoneRaw: parsed.phoneRaw,
            paid,
            qty,
            ticketPrice,
            raw,
          });
          current = null;
          continue;
        }

        const amount = qty * ticketPrice;
        const diff = paid - amount;

        current = {
          startRow: excelRow,
          purchasedAt: effectiveDate,
          phoneRaw: parsed.phoneRaw,
          phoneE164: parsed.phoneE164,
          paid,
          qty,
          amount,
          diff,
        };
        groups.push(current);
        continue;
      }

      // ✅ CASE 2: continuation зөвхөн phone нүд ХООСОН үед
      if (phoneText === "") {
        if (!current) {
          skipped.push({ row: excelRow, reason: "continuation боловч өмнөх purchase алга", paid, ticketPrice, raw });
          continue;
        }

        if (paid <= 0) {
          skipped.push({ row: excelRow, reason: "continuation amount хоосон", phoneRaw: current.phoneRaw, paid, ticketPrice, raw });
          continue;
        }

        const newPaid = current.paid + paid;

        if (newPaid < ticketPrice) {
          skipped.push({ row: excelRow, reason: "continuation нэмээд ч дутуу", phoneRaw: current.phoneRaw, paid: newPaid, ticketPrice, raw });
          continue;
        }

        const qty = Math.floor(newPaid / ticketPrice);
        if (!Number.isFinite(qty) || qty <= 0 || qty > MAX_QTY) {
          skipped.push({ row: excelRow, reason: "continuation qty буруу", phoneRaw: current.phoneRaw, paid: newPaid, qty, ticketPrice, raw });
          continue;
        }

        current.paid = newPaid;
        current.qty = qty;
        current.amount = qty * ticketPrice;
        current.diff = current.paid - current.amount;

        continue;
      }

      skipped.push({ row: excelRow, reason: "дан текст/утас олдсонгүй", phoneRaw: phoneText, paid, ticketPrice, raw });
      current = null;
      continue;
    }

    // ---- ДАВХАРДАЛ ШАЛГАХ ----
    // Өмнө нь оруулсан гүйлгээ (утас + цаг + дүн ижил) дахин орвол код/SMS үүсгэхгүй.
    // DB-д N удаа байгаа бол файлын эхний N тохиолдлыг алгасна (нэг файлд жинхэнэ 2 ижил гүйлгээ байж болно).
    const existing = await prisma.purchase.findMany({
      where: { raffleId },
      select: { phoneE164: true, createdAt: true, paidAmount: true, amount: true },
    });
    const existingCount = new Map<string, number>();
    for (const p of existing) {
      const k = txKey(p.phoneE164, p.createdAt, p.paidAmount ?? p.amount);
      existingCount.set(k, (existingCount.get(k) ?? 0) + 1);
    }

    let duplicateSkipped = 0;
    const freshGroups: Group[] = [];
    for (const g of groups) {
      const k = txKey(g.phoneE164, g.purchasedAt, g.paid);
      const left = existingCount.get(k) ?? 0;
      if (left > 0) {
        existingCount.set(k, left - 1);
        duplicateSkipped++;
        skipped.push({
          row: g.startRow,
          reason: "давхардсан гүйлгээ (өмнө нь оруулсан)",
          phoneRaw: g.phoneRaw,
          paid: g.paid,
          qty: g.qty,
          ticketPrice,
        });
        continue;
      }
      freshGroups.push(g);
    }
    groups.length = 0;
    groups.push(...freshGroups);

    // ---- INSERT ----
    const BATCH_PURCHASE = 80;
    const TICKET_CHUNK = 2000;

    let insertedPurchases = 0;
    let insertedTickets = 0;
    let skippedTickets = 0;

    const allPurchaseIds: string[] = [];

    for (let b = 0; b < groups.length; b += BATCH_PURCHASE) {
      const batch = groups.slice(b, b + BATCH_PURCHASE);

      const result = await prisma.$transaction(
        async (tx:any) => {
          const counter = await tx.raffleCounter.upsert({
            where: { raffleId },
            create: { raffleId, nextSeq: 1 },
            update: {},
          });

          let nextSeq = counter.nextSeq;
          const prefix = raffleId.slice(0, 4).toUpperCase();

          const purchaseIds: string[] = [];
          const ticketsAll: Array<{ raffleId: string; purchaseId: string; code: string; createdAt: Date }> = [];

          for (const g of batch) {
            const uniqueKey = sha1(
              `${raffleId}:${sourceFile}:${g.startRow}:${g.phoneE164}:${g.purchasedAt.toISOString()}:${g.paid}`
            );

            const purchase = await tx.purchase.upsert({
              where: { uniqueKey },
              update: {
                phoneRaw: g.phoneRaw,
                phoneE164: g.phoneE164,
                qty: g.qty,
                amount: g.amount,
                paidAmount: g.paid,
                overpayDiff: g.diff,
                createdAt: g.purchasedAt,
              } as any,
              create: {
                raffleId,
                phoneRaw: g.phoneRaw,
                phoneE164: g.phoneE164,
                qty: g.qty,
                amount: g.amount,
                paidAmount: g.paid,
                overpayDiff: g.diff,
                createdAt: g.purchasedAt,
                uniqueKey,
              } as any,
            });

            purchaseIds.push(purchase.id);

            const startSeq = nextSeq;
            nextSeq += g.qty;

            for (let i = 0; i < g.qty; i++) {
              const n = startSeq + i;
              ticketsAll.push({
                raffleId,
                purchaseId: purchase.id,
                code: `${prefix}-${pad6(n)}`,
                createdAt: g.purchasedAt,
              });
            }
          }

          for (let i = 0; i < ticketsAll.length; i += TICKET_CHUNK) {
            const chunk = ticketsAll.slice(i, i + TICKET_CHUNK);
            const created = await tx.ticket.createMany({ data: chunk, skipDuplicates: true });
            insertedTickets += created.count;
            skippedTickets += chunk.length - created.count;
          }

          await tx.raffleCounter.update({ where: { raffleId }, data: { nextSeq } });

          return { purchaseIds, insertedPurchases: batch.length };
        },
        { timeout: 600000, maxWait: 60000 }
      );

      insertedPurchases += result.insertedPurchases;
      allPurchaseIds.push(...result.purchaseIds);
    }

    // SMS optional
    const smsEnabled = (process.env.SMS_ENABLED || "true").toLowerCase() !== "false";
    if (smsEnabled && allPurchaseIds.length > 0) {
      await runPool(allPurchaseIds, 5, (id) => sendPurchaseSms(id));
    }

    const overpayPreview = groups
      .filter((g) => g.diff > 0)
      .slice(0, 500)
      .map((g) => ({
        row: g.startRow,
        phone: g.phoneE164,
        paid: g.paid,
        qty: g.qty,
        expected: g.amount,
        overpayDiff: g.diff,
      }));

    return NextResponse.json({
      ok: true,
      raffleId,
      sourceFile,
      parsedGroups: groups.length,
      insertedPurchases,
      insertedTickets,
      skippedTickets,
      duplicateSkipped,
      overpaidCount: groups.filter((g) => g.diff > 0).length,
      skippedCount: skipped.length,
      overpayPreview,
      skippedPreview: skipped.slice(0, 500),
      // Excel татахад: буцаагдсан бүх мөр (raw-гүй)
      skippedAll: skipped.map(({ raw, ...s }) => s),
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e?.message || "Серверийн алдаа" }, { status: 500 });
  }
}
