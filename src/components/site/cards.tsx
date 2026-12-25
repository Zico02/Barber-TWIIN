import Link from "next/link";
import Image from "next/image";
import clsx from "clsx";
import { ArrowUpRight, Clock, Quote, Phone } from "lucide-react";
import type { Barber, Review, Service } from "@/lib/domain/types";
import type { Dict } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { formatServicePrice } from "@/lib/domain/pricing";
import { formatDuration } from "@/lib/domain/time";
import { whatsappLink } from "@/lib/domain/phone";
import { ServiceIcon } from "@/components/brand/ServiceIcon";
import { MarbleTile, cropFor } from "@/components/brand/MarbleTile";
import { WhatsAppIcon } from "@/components/brand/SocialIcons";
import { Stars } from "@/components/ui";

export function ServiceCard({ service, t, compact }: { service: Service; t: Dict; compact?: boolean }) {
  return (
    <>
      {/* Phones: one compact, fully tappable row (a price list), instead of a tall card */}
      <Link href={`/reservation?service=${service.id}`} className="card flex items-center gap-3 px-3.5 py-3 active:border-gold sm:hidden">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-gold">
          <ServiceIcon name={service.icon} className="h-[18px] w-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-serif text-lg leading-tight">{service.name}</span>
          <span className="flex items-center gap-1 text-[11px] text-ivory-muted">
            <Clock className="h-3 w-3 text-gold" />
            {formatDuration(service.durationMinutes)}
          </span>
        </span>
        <span className="shrink-0 text-end font-serif text-xl text-gold-metal">{formatServicePrice(service, t.common.from)}</span>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-gold rtl:-scale-x-100" />
      </Link>
    <article className="card card-hover group hidden h-full flex-col p-6 sm:flex">
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line text-gold transition group-hover:border-gold group-hover:text-gold-light">
          <ServiceIcon name={service.icon} />
        </span>
        <span className="text-end font-serif text-3xl text-gold-metal">{formatServicePrice(service, t.common.from)}</span>
      </div>
      <h3 className="mt-5 font-serif text-2xl">{service.name}</h3>
      {!compact && <p className="mt-2 flex-1 text-sm leading-relaxed text-ivory-muted">{service.description}</p>}
      <div className="mt-5 flex items-center justify-between border-t border-hair pt-4 text-xs">
        <span className="flex items-center gap-1.5 text-ivory-muted">
          <Clock className="h-3.5 w-3.5 text-gold" />
          {formatDuration(service.durationMinutes)}
        </span>
        <Link href={`/reservation?service=${service.id}`} className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-gold hover:text-gold-light">
          {t.common.bookNow}
          <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
        </Link>
      </div>
    </article>
    </>
  );
}

/** Soft gold stage glow behind the barber on hover — same light as the lineup stage (parent needs `group`). */
export function Spotlight() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
      style={{ background: "radial-gradient(ellipse 60% 55% at 50% 42%, rgba(201,154,53,0.30), rgba(201,154,53,0.10) 45%, transparent 70%)" }}
    />
  );
}

export function BarberPortrait({ barber, className, rounded }: { barber: Barber; className?: string; rounded?: boolean }) {
  if (!barber.photoUrl) return <MarbleTile seed={barber.slug} monogram={barber.name[0]!} caption={barber.title} className={className} rounded={rounded} />;
  // Cut-out photos sit on a crop of the black marble with a warm gold glow.
  return (
    <div
      className={clsx("relative isolate overflow-hidden bg-ink-2", rounded && "rounded-full", className)}
      style={{ backgroundImage: "url(/images/marble.webp)", backgroundSize: "260%", backgroundPosition: cropFor(barber.slug) }}
    >
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_35%,rgba(201,154,53,0.22),rgba(5,5,5,0.78)_68%)]" />
      {!rounded && <Spotlight />}
      {rounded ? (
        <Image src={barber.photoUrl} alt={barber.name} fill sizes="64px" className="object-cover object-top" />
      ) : (
        // Height-driven so every barber appears at the same scale whatever the photo's width.
        <Image
          src={barber.photoUrl}
          alt={barber.name}
          width={800}
          height={1100}
          sizes="(min-width: 1024px) 33vw, 100vw"
          className="absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 transition duration-500 group-hover:brightness-105"
        />
      )}
    </div>
  );
}

export function BarberContact({ barber, className }: { barber: Barber; className?: string }) {
  if (!barber.phone) return null;
  return (
    <div className={clsx("flex gap-2", className)}>
      <a href={`tel:${barber.phone}`} className="btn-outline btn-sm" aria-label={`Appeler ${barber.name}`}>
        <Phone className="h-4 w-4" />
      </a>
      <a href={whatsappLink(barber.phone)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm" aria-label={`WhatsApp ${barber.name}`}>
        <WhatsAppIcon className="h-4 w-4" />
      </a>
    </div>
  );
}

export function BarberCard({ barber, t }: { barber: Barber; t: Dict }) {
  return (
    // Same structure on every card (equal height, buttons aligned at the bottom), whatever the
    // number of specialties or whether the barber has a phone number.
    <article className="card card-hover group flex h-full flex-col overflow-hidden">
      <Link href={`/barbiers/${barber.slug}`} className="block">
        <BarberPortrait barber={barber} className="aspect-[4/5] w-full transition duration-700 group-hover:scale-[1.02]" />
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-serif text-3xl">{barber.name}</h3>
          {barber.reviewCount > 0 && (
            <span className="flex items-center gap-1.5 text-sm text-gold-light">
              <Stars value={barber.rating} />
              {barber.rating.toFixed(1)}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-gold">{barber.title}</p>
        {barber.experienceYears > 0 && <p className="mt-3 text-sm text-ivory-muted">{fmt(t.barbers.experience, { n: barber.experienceYears })}</p>}
        <ul className="mt-4 flex flex-wrap content-start gap-1.5">
          {barber.specialties.map((s) => (
            <li key={s} className="rounded-sm border border-hair px-2 py-0.5 text-[11px] text-ivory-muted">
              {s}
            </li>
          ))}
        </ul>
        <div className="mt-auto grid gap-2 pt-6">
          <Link href={`/reservation?barber=${barber.id}`} className="btn-gold btn-sm w-full whitespace-nowrap">
            {fmt(t.barbers.bookWith, { name: barber.name })}
          </Link>
          {/* Call / WhatsApp; an invisible placeholder keeps the same height when there is no number */}
          <div className={clsx("grid grid-cols-2 gap-2", !barber.phone && "invisible")} aria-hidden={!barber.phone || undefined}>
            <a href={barber.phone ? `tel:${barber.phone}` : undefined} className="btn-outline btn-sm" aria-label={`Appeler ${barber.name}`} tabIndex={barber.phone ? undefined : -1}>
              <Phone className="h-4 w-4" />
            </a>
            <a href={barber.phone ? whatsappLink(barber.phone) : undefined} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm" aria-label={`WhatsApp ${barber.name}`} tabIndex={barber.phone ? undefined : -1}>
              <WhatsAppIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ReviewCard({ review, barberName }: { review: Review; barberName?: string }) {
  return (
    <figure className="card relative flex h-full flex-col p-7">
      <Quote className="absolute end-6 top-6 h-8 w-8 text-gold/20" />
      <Stars value={review.ratings.overall} />
      <blockquote className="mt-4 flex-1 font-serif text-xl leading-snug text-ivory">“{review.comment}”</blockquote>
      <figcaption className="mt-6 flex items-center justify-between border-t border-hair pt-4 text-sm">
        <span className="font-semibold text-ivory">{review.authorName}</span>
        {barberName && <span className="text-xs uppercase tracking-wider text-gold">{barberName}</span>}
      </figcaption>
    </figure>
  );
}
