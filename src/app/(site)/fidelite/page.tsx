import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { getRepo } from "@/lib/repo";
import { PageHero } from "@/components/site/PageHero";
import { LoyaltyLookup } from "@/components/loyalty/LoyaltyLookup";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.loyalty.title, description: t.loyalty.subtitle, robots: { index: false } };
}

export default async function LoyaltyPage({ searchParams }: { searchParams: Promise<{ carte?: string }> }) {
  const [{ t }, sp, shop] = await Promise.all([getT(), searchParams, getRepo().getShop()]);
  const code = /^TW-[A-Z0-9]{5}$/i.test(sp.carte ?? "") ? sp.carte!.toUpperCase() : "";
  return (
    <>
      <PageHero eyebrow={t.loyalty.eyebrow} title={t.loyalty.title} text={t.loyalty.subtitle} />
      <section className="section">
        <div className="container-x max-w-xl">
          <LoyaltyLookup initialCode={code} shopWhatsapp={shop.whatsapp} />
        </div>
      </section>
    </>
  );
}
