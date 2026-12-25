"use client";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Gift, Minus, Scissors, Send, UserPlus } from "lucide-react";
import { addLoyaltyEventAction, getLoyaltyCardAction } from "@/actions/loyalty";
import { LOYALTY_LABEL, STAMPS_FOR_REWARD, type LoyaltyCard, type LoyaltyKind } from "@/lib/domain/loyalty";
import { formatDateShort, formatTime } from "@/lib/domain/time";
import { whatsappLink } from "@/lib/domain/phone";
import { useToast } from "@/components/ui/Toast";
import { Skeleton } from "@/components/ui";
import { WhatsAppIcon } from "@/components/brand/SocialIcons";
import { LoyaltyCardView } from "./LoyaltyCardView";

/** Staff view of a client's loyalty card: stamps, + Coupe / + Parrainage / free haircut / correction, history. */
export function LoyaltyPanel({ customerId, onChange, historyIn }: { customerId: string; onChange?: (card: LoyaltyCard) => void; /** id of an element elsewhere (e.g. the profile's right column) to show the stamp history in */ historyIn?: string }) {
  const toast = useToast();
  const [card, setCard] = useState<LoyaltyCard | null>(null);
  const [referral, setReferral] = useState("");
  const [askReferral, setAskReferral] = useState(false);
  const [pending, start] = useTransition();
  const [historyTarget, setHistoryTarget] = useState<HTMLElement | null>(null);
  useEffect(() => setHistoryTarget(historyIn ? document.getElementById(historyIn) : null), [historyIn]);

  useEffect(() => {
    let alive = true;
    getLoyaltyCardAction(customerId).then((r) => {
      if (!alive) return;
      if (r.ok) setCard(r.data);
      else toast("error", r.message);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  const add = (kind: LoyaltyKind, note?: string) =>
    start(async () => {
      const r = await addLoyaltyEventAction({ customerId, kind, note });
      if (!r.ok) return toast("error", r.message);
      setCard(r.data);
      onChange?.(r.data);
      setAskReferral(false);
      setReferral("");
      const msg = { visit: "Tampon ajouté (coupe)", referral: "Tampon ajouté (parrainage)", redeem: "Coupe offerte utilisée", correction: "Tampon retiré" }[kind];
      toast("success", r.data.points >= STAMPS_FOR_REWARD && kind !== "redeem" ? `${msg} — 🎁 coupe offerte disponible !` : msg);
    });

  if (!card) return <Skeleton className="h-72 w-full" />;

  const history = (
    <div>
        <p className="label">Historique des tampons</p>
        {card.events.length === 0 ? (
          <p className="text-sm text-ivory-dim">Aucun tampon pour le moment.</p>
        ) : (
          <ul className="max-h-48 divide-y divide-hair overflow-y-auto rounded border border-hair">
            {card.events.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                <span className="min-w-0">
                  <span className="text-ivory">{LOYALTY_LABEL[e.kind]}</span>
                  {e.note && <span className="text-ivory-dim"> · {e.note}</span>}
                  <span className="block text-ivory-dim">
                    {formatDateShort(e.createdAt)} {formatTime(e.createdAt)}
                    {e.actorName ? ` · par ${e.actorName}` : ""}
                  </span>
                </span>
                <span className={e.points > 0 ? "font-semibold text-gold-light" : "font-semibold text-ivory-dim"}>{e.points > 0 ? `+${e.points}` : e.points}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
  );

  const ready = card.points >= STAMPS_FOR_REWARD;
  const cardUrl = typeof window !== "undefined" ? `${window.location.origin}/fidelite?carte=${card.cardCode}` : "";
  const waText = `Bonjour ${card.name.split(" ")[0]} ! Voici votre carte fidélité Barber TWIIN : ${card.points}/${STAMPS_FOR_REWARD} tampons.\nCode : ${card.cardCode}\n${cardUrl}\n(à ouvrir avec votre numéro de téléphone)`;

  return (
    <div className="space-y-4">
      <LoyaltyCardView name={card.name} cardCode={card.cardCode} points={card.points} showQr={false} />
      <p className="flex items-center justify-between rounded border border-hair px-3 py-2 text-xs text-ivory-muted">
        Code carte du client
        <span className="font-display text-sm tracking-[0.2em] text-gold-light" data-card-code>{card.cardCode}</span>
      </p>

      <div className="grid grid-cols-2 gap-2">
        <button className="btn-gold btn-sm" disabled={pending} onClick={() => add("visit")}>
          <Scissors className="h-4 w-4" /> + 1 Coupe
        </button>
        <button className="btn-outline btn-sm" disabled={pending} onClick={() => setAskReferral((v) => !v)} aria-expanded={askReferral}>
          <UserPlus className="h-4 w-4" /> + 1 Parrainage
        </button>
      </div>
      {askReferral && (
        <div className="flex gap-2 rounded border border-hair p-2">
          <input className="field flex-1" placeholder="Nom du nouveau client (facultatif)" value={referral} onChange={(e) => setReferral(e.target.value)} maxLength={80} />
          <button className="btn-gold btn-sm" disabled={pending} onClick={() => add("referral", referral ? `A amené : ${referral}` : undefined)}>
            Valider
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button
          className={ready ? "btn btn-sm border border-gold bg-gold/15 text-gold-light hover:bg-gold/25" : "btn btn-sm border border-hair text-ivory-dim"}
          disabled={pending || !ready}
          onClick={() => add("redeem")}
          title={ready ? "Utiliser la coupe offerte (−10 tampons)" : `Disponible à ${STAMPS_FOR_REWARD} tampons`}
        >
          <Gift className="h-4 w-4" /> Utiliser la coupe offerte
        </button>
        <button className="btn-ghost btn-sm" disabled={pending || card.points === 0} onClick={() => add("correction")} title="Retirer un tampon ajouté par erreur">
          <Minus className="h-4 w-4" /> Retirer 1 tampon
        </button>
      </div>

      {card.phone && (
        <a href={whatsappLink(card.phone, waText)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm w-full">
          <WhatsAppIcon className="h-4 w-4" /> <Send className="h-3.5 w-3.5" /> Envoyer la carte au client
        </a>
      )}

      {historyIn ? historyTarget && createPortal(history, historyTarget) : history}
    </div>
  );
}
