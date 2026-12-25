"use client";
import { useEffect, useState } from "react";
import clsx from "clsx";
import QRCode from "qrcode";
import { Gift, Scissors } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { STAMPS_FOR_REWARD, loyaltyProgress } from "@/lib/domain/loyalty";

/**
 * The loyalty card: 10 stamp circles (scissors), a gift on the 10th, the next reward,
 * and a QR code the barber scans to open the client's card in the staff area.
 */
export function LoyaltyCardView({ name, cardCode, points, showQr = true, className }: { name: string; cardCode: string; points: number; showQr?: boolean; className?: string }) {
  const { t } = useI18n();
  const L = t.loyalty;
  const { filled, rewardReady, missing, extra } = loyaltyProgress(points);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!showQr) return;
    // Scanning it (staff, logged in) opens this client's card in the dashboard.
    const url = `${window.location.origin}/dashboard/clients?carte=${encodeURIComponent(cardCode)}`;
    QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 360, color: { dark: "#0a0a0a", light: "#FBF8F1" } }).then(setQr, () => setQr(null));
  }, [cardCode, showQr]);

  return (
    <div className={clsx("relative overflow-hidden rounded-xl border border-gold/50 bg-ink-2 p-5 shadow-gold sm:p-6", className)}>
      {/* Marble + gold glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[url('/images/marble.webp')] bg-cover bg-center opacity-35" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,rgba(201,154,53,0.16),transparent_70%)]" />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-gold-light via-gold to-gold-dark text-ink shadow-[0_6px_18px_-6px_rgba(201,154,53,0.7)]">
              <Scissors className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="whitespace-nowrap font-display text-sm font-semibold uppercase tracking-[0.18em] text-gold-light">Barber TWIIN</p>
              <p className="truncate text-sm text-ivory">{name}</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-[10px] uppercase tracking-[0.2em] text-ivory-muted">{L.stamps}</p>
            <p className="whitespace-nowrap font-serif text-3xl leading-none text-gold-light tabular-nums">
              {filled} <span className="text-xl text-ivory-dim">/ {STAMPS_FOR_REWARD}</span>
            </p>
          </div>
        </div>

        {/* 10 stamps: 2 rows of 5, the 10th is the gift */}
        <ol className="mt-5 grid grid-cols-5 gap-2.5 sm:gap-3" aria-label={`${filled} / ${STAMPS_FOR_REWARD}`}>
          {Array.from({ length: STAMPS_FOR_REWARD }, (_, i) => {
            const on = i < filled;
            const gift = i === STAMPS_FOR_REWARD - 1;
            return (
              <li
                key={i}
                className={clsx(
                  "flex aspect-square items-center justify-center rounded-full transition",
                  on
                    ? "bg-gradient-to-b from-gold-pale via-gold-light to-gold text-ink shadow-[0_4px_14px_-4px_rgba(201,154,53,0.8)]"
                    : "border-2 border-dashed border-gold/35 text-gold/45",
                  gift && on && "ring-2 ring-gold-light/60 ring-offset-2 ring-offset-ink-2",
                )}
              >
                {gift ? <Gift className="h-[42%] w-[42%]" /> : on ? <Scissors className="h-[42%] w-[42%]" /> : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-hair pt-4">
          {rewardReady ? (
            <div>
              <p className="font-serif text-xl text-gold-light">🎁 {L.ready}</p>
              <p className="mt-0.5 text-xs text-ivory-muted">{L.readyHint}</p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-ivory-muted">{L.nextReward}</p>
                <p className="mt-0.5 font-semibold text-ivory">
                  {L.freeCut} <Scissors className="inline h-3.5 w-3.5 text-gold" />
                </p>
              </div>
              <div className="text-end">
                <p className="text-[10px] uppercase tracking-[0.2em] text-ivory-muted">{L.missing}</p>
                <p className="mt-0.5 font-semibold text-gold-light">{fmt(L.stampsN, { n: missing })}</p>
              </div>
            </>
          )}
        </div>
        {extra > 0 && <p className="mt-1 text-end text-xs text-gold">{fmt(L.extra, { n: extra })}</p>}

        {showQr && (
          <div className="mt-5 flex flex-col items-center">
            <div className="rounded-lg bg-[#FBF8F1] p-2.5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)]">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt={`QR ${cardCode}`} className="h-36 w-36 sm:h-40 sm:w-40" />
              ) : (
                <div className="h-36 w-36 animate-pulse rounded bg-black/10 sm:h-40 sm:w-40" />
              )}
            </div>
            <span className="-mt-3 rounded-md bg-gradient-to-b from-gold-light via-gold to-gold-dark px-5 py-1.5 font-display text-sm font-semibold uppercase tracking-[0.25em] text-ink shadow-[0_8px_20px_-6px_rgba(201,154,53,0.7)]">
              {cardCode}
            </span>
            <p className="mt-2 text-center text-xs text-ivory-muted">{L.showBarber}</p>
          </div>
        )}
      </div>
    </div>
  );
}
