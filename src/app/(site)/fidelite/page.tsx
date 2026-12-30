import type { Metadata } from "next";
import { Gift } from "lucide-react";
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
    appleWebApp: { capable: true, title: "Barber TWIIN Client", statusBarStyle: "black" },
    icons: { icon: "/icon.svg", apple: "/images/app/icon-180.png" },
    manifest: code ? `/api/card-manifest?carte=${code}` : "/api/card-manifest",
  };
}

export default async function LoyaltyPage({ searchParams }: { searchParams: Promise<{ carte?: string }> }) {
  const [{ t }, sp, shop] = await Promise.all([getT(), searchParams, getRepo().getShop()]);
  const code = validCode(sp.carte);
  // "earn · earn · reward": the reward goes on its own line with a gift
  const parts = t.loyalty.subtitle.replace(/\.$/, "").split(" · ");
  const reward = parts.pop();
  return (
    <>
      <PageHero eyebrow={t.loyalty.eyebrow} title={t.loyalty.title} text={
          <>
            <span className="block">{parts.join(" · ")}</span>
            <span className="mt-1 flex items-center justify-center gap-2 font-medium text-gold-light">
              {reward} <Gift className="h-[1.15em] w-[1.15em] shrink-0" aria-hidden />
            </span>
          </>
        } />
      <section className="section">
        <div className="container-x max-w-xl">
          <LoyaltyLookup initialCode={code} shopWhatsapp={shop.whatsapp} />
        </div>
      </section>
    </>
  );
}
