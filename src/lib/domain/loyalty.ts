/** Loyalty card: 1 stamp per haircut, 1 per referred new client; 10 stamps = 1 free haircut. */
export const STAMPS_FOR_REWARD = 10;

export type LoyaltyKind = "visit" | "referral" | "redeem" | "correction";

/** Stamps each action adds (keep in sync with staff_loyalty_add). */
export const LOYALTY_DELTA: Record<LoyaltyKind, number> = { visit: 1, referral: 1, redeem: -STAMPS_FOR_REWARD, correction: -1 };

export const LOYALTY_LABEL: Record<LoyaltyKind, string> = {
  visit: "Coupe",
  referral: "Parrainage",
  redeem: "Coupe gratuite utilisée",
  correction: "Correction",
};

export interface LoyaltyEvent {
  id: string;
  kind: LoyaltyKind;
  points: number;
  note: string | null;
  actorName: string | null;
  createdAt: string;
}

/** Full card, for staff. */
export interface LoyaltyCard {
  customerId: string;
  name: string;
  phone: string;
  email: string | null;
  cardCode: string;
  points: number;
  visits: number;
  events: LoyaltyEvent[];
}

/** What a client sees on /fidelite (first name only, no phone). */
export interface PublicLoyaltyCard {
  firstName: string;
  cardCode: string;
  points: number;
  visits: number;
  events: Pick<LoyaltyEvent, "kind" | "points" | "createdAt">[];
}

export function loyaltyProgress(points: number) {
  const filled = Math.min(points, STAMPS_FOR_REWARD);
  const rewardReady = points >= STAMPS_FOR_REWARD;
  return { filled, rewardReady, missing: rewardReady ? 0 : STAMPS_FOR_REWARD - points, extra: Math.max(0, points - STAMPS_FOR_REWARD) };
}

export function newCardCode() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "TW-";
  for (let i = 0; i < 5; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}
