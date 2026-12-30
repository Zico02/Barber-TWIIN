"use client";
import { useEffect, useState, useTransition } from "react";
import { Gift, Scissors, Users } from "lucide-react";
import { publicLoyaltyCardAction } from "@/actions/loyalty";
import type { PublicLoyaltyCard } from "@/lib/domain/loyalty";
import { whatsappLink } from "@/lib/domain/phone";
import { WhatsAppIcon } from "@/components/brand/SocialIcons";
import { useI18n } from "@/lib/i18n/client";
import { formatDateLong } from "@/lib/domain/time";
import { Field, Spinner } from "@/components/ui";
import { AddToHome, linkCardToPage } from "./AddToHome";
import { LoyaltyCardView } from "./LoyaltyCardView";

const STORE_KEY = "bt_loyalty"; // remembers phone + code on this device (convenience only)

export function LoyaltyLookup({ initialCode, shopWhatsapp }: { initialCode: string; shopWhatsapp: string }) {
  const { t, locale } = useI18n();
  const L = t.loyalty;
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [card, setCard] = useState<PublicLoyaltyCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const open = (c: string, p: string, silent = false) =>
    start(async () => {
      const r = await publicLoyaltyCardAction({ cardCode: c, phone: p });
      if (r.ok && r.data) {
        setCard(r.data);
        linkCardToPage(r.data.cardCode);
        setError(null);
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify({ code: r.data.cardCode, phone: p }));
        } catch {}
      } else if (!silent) setError(r.ok ? L.notFound : r.message);
    });

  // Same device as last time: open the card straight away.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null") as { code: string; phone: string } | null;
      if (saved && (!initialCode || saved.code === initialCode)) {
        setCode(saved.code);
        setPhone(saved.phone);
        open(saved.code, saved.phone, true);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (card) {
    const icon = { visit: Scissors, referral: Users, redeem: Gift, correction: Scissors };
    return (
      <div className="space-y-6">
        <LoyaltyCardView name={card.firstName} cardCode={card.cardCode} points={card.points} />
        <AddToHome />
        <div className="card p-5">
          <p className="eyebrow">{L.history}</p>
          {card.events.length === 0 ? (
            <p className="mt-3 text-sm text-ivory-muted">{L.noHistory}</p>
          ) : (
            <ul className="mt-3 divide-y divide-hair">
              {card.events.map((e, i) => {
                const Icon = icon[e.kind];
                return (
                  <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-gold" /> {L.kinds[e.kind]}
                    </span>
                    <span className="flex items-center gap-3 text-xs text-ivory-muted">
                      <span className="first-letter:uppercase">{formatDateLong(e.createdAt, locale)}</span>
                      <span className={e.points > 0 ? "font-semibold text-gold-light" : "font-semibold text-ivory-dim"}>{e.points > 0 ? `+${e.points}` : e.points}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <button
          className="btn-ghost btn-sm mx-auto flex"
          onClick={() => {
            setCard(null);
            linkCardToPage(null);
            try {
              localStorage.removeItem(STORE_KEY);
            } catch {}
          }}
        >
          {L.change}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form
        className="card space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          open(code, phone);
        }}
      >
        <Field label={t.common.phone} htmlFor="lc-phone">
          <input id="lc-phone" className="field" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06 12 34 56 78" required />
        </Field>
        <Field label={L.code} htmlFor="lc-code" hint={L.codeHint}>
          <input id="lc-code" className="field uppercase tracking-[0.2em]" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="TW-XXXXX" maxLength={8} required />
        </Field>
        {/* The client writes from their own WhatsApp, so the shop can check the number before sending the card. */}
        {shopWhatsapp && (
          <div className="rounded border border-hair p-3 text-sm">
            <a
              href={whatsappLink(shopWhatsapp, phone.trim() ? `${L.forgotMessage} ${L.forgotNumber} ${phone.trim()}` : L.forgotMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-medium text-gold-light hover:underline"
              data-forgot-code
            >
              <WhatsAppIcon className="h-4 w-4" /> {L.forgot}
            </a>
            <p className="mt-1 text-xs text-ivory-muted">{L.forgotHint}</p>
          </div>
        )}
        {error && <p className="rounded border border-bad/40 bg-bad-bg px-3 py-2 text-sm text-ivory">{error}</p>}
        <button className="btn-gold w-full" disabled={pending}>
          {pending ? <Spinner className="border-ink/30 border-t-ink" /> : <Gift className="h-4 w-4" />} {L.open}
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-3">
        {L.how.map((s, i) => (
          <div key={s.title} className="card p-4 text-center">
            <span className="font-display text-sm text-gold">0{i + 1}</span>
            <p className="mt-1 font-serif text-lg leading-tight">{s.title}</p>
            <p className="mt-1 text-xs text-ivory-muted">{s.text}</p>
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-ivory-dim">{L.noCard}</p>
    </div>
  );
}
