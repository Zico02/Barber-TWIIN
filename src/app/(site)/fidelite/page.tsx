import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { getRepo } from "@/lib/repo";
import { PageHero } from "@/components/site/PageHero";
import { LoyaltyLookup } from "@/components/loyalty/LoyaltyLookup";

export const dynamic = "force-dynamic";

const validCode = (c?: string) => (/^TW-[A-Z0-9]{5}$/i.test(c ?? "") ? c!.toUpperCase() : "");

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ carte?: string }> }): Promise<Metadata> {
  const [{ t }, sp] = await Promise.all([getT(), searchParams]);
  const code = validCode(sp.carte);
  return {
    title: t.loyalty.title,
    description: t.loyalty.subtitle,
    robots: { index: false },
    appleWebApp: { capable: true, title: "Barber TWIIN", statusBarStyle: "black" },
    ...(code ? { manifest: `/api/card-manifest?carte=${code}` } : {}),
  };
}

export default async function LoyaltyPage({ searchParams }: { searchParams: Promise<{ carte?: string }> }) {
  const [{ t }, sp, shop] = await Promise.all([getT(), searchParams, getRepo().getShop()]);
  const code = validCode(sp.carte);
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
