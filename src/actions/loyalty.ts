"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepo } from "@/lib/repo";
import { getSession } from "@/lib/auth/session";
import { assertStaff } from "@/lib/domain/permissions";
import { phoneSchema } from "@/lib/domain/validation";
import { safe } from "./_util";

const kindSchema = z.enum(["visit", "referral", "redeem", "correction"]);
const cardCodeSchema = z.string().trim().toUpperCase().regex(/^TW-[A-Z0-9]{5}$/, "Code de carte invalide (ex. TW-4K7Q2)");

async function staff() {
  const session = await getSession();
  assertStaff(session);
  return session;
}

/** Staff: a client's loyalty card (stamps + history). */
export async function getLoyaltyCardAction(customerId: string) {
  return safe(async () => {
    await staff();
    return getRepo().getLoyaltyCard(z.string().min(1).parse(customerId));
  });
}

/** Staff: +1 haircut, +1 referral, use the free haircut (−10) or remove one stamp (correction). */
export async function addLoyaltyEventAction(input: { customerId: string; kind: z.input<typeof kindSchema>; note?: string }) {
  return safe(async () => {
    const session = await staff();
    const data = z.object({ customerId: z.string().min(1), kind: kindSchema, note: z.string().trim().max(120).optional() }).parse(input);
    const card = await getRepo().addLoyaltyEvent(data.customerId, data.kind, data.note ?? null, { id: session.userId, name: session.name });
    revalidatePath("/dashboard/clients");
    return card;
  });
}

/** Staff: find a client by card code (scanned QR) or phone number. */
export async function findLoyaltyCustomerAction(query: string) {
  return safe(async () => {
    await staff();
    const q = z.string().trim().min(4).max(40).parse(query);
    return getRepo().findLoyaltyCustomer(q);
  });
}

/** Staff: create a client (name, phone, optional email) and return their id. */
export async function createCustomerAction(input: { name: string; phone: string; email?: string }) {
  return safe(async () => {
    await staff();
    const data = z
      .object({
        name: z.string().trim().min(2, "Nom trop court").max(80),
        phone: phoneSchema,
        email: z.string().trim().email("E-mail invalide").max(120).optional().or(z.literal("")),
      })
      .parse(input);
    const id = await getRepo().createCustomer({ name: data.name, phone: data.phone, email: data.email || null });
    revalidatePath("/dashboard/clients");
    return id;
  }, "Client enregistré");
}

/** Public (/fidelite): phone + card code must both match. */
export async function publicLoyaltyCardAction(input: { cardCode: string; phone: string }) {
  return safe(async () => {
    const data = z.object({ cardCode: cardCodeSchema, phone: phoneSchema }).parse(input);
    const card = await getRepo().publicLoyaltyCard(data.cardCode, data.phone);
    if (!card) return null;
    return card;
  });
}
