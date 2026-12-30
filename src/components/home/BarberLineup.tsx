"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Barber } from "@/lib/domain/types";
import { BarberCard, Spotlight } from "@/components/site/cards";
import { useI18n } from "@/lib/i18n/client";

/**
 * "Starting lineup" reveal, like a football TV line-up:
 *   1. the centre barber fades in as a ghost, becomes solid, name plate slides in, then crosses his arms;
 *   2. the two inner barbers appear on his sides at the same time and do the same;
 *   3. the two outer barbers follow, a little smaller and lower, like a formation;
 *   4. the lineup fades out and turns into the regular barber cards.
 * The arm cross uses `introPhotoUrl` (arms relaxed) → `photoUrl` (arms crossed) when available;
 * otherwise a short "settle into pose" motion is used.
 */
type Phase = 0 | 1 | 2 | 3; // 0 hidden · 1 ghost · 2 solid + plate · 3 arms crossed
type Tier = "centre" | "inner" | "outer";

const TIMELINE = {
  centre: { ghost: 200, solid: 750, cross: 1500 },
  inner: { ghost: 2100, solid: 2650, cross: 3400 },
  outer: { ghost: 3700, solid: 4250, cross: 5000 },
  out: 6400, // hold the full lineup, then fade it out…
  cards: 6900, // …and reveal the barber cards
};

/** `order`: barber slugs from left to right; the middle one is the centre of the lineup. */
export function BarberLineup({ barbers, order }: { barbers: Barber[]; order: string[] }) {
  const { t } = useI18n();
  const stage = useRef<HTMLDivElement>(null);
  const [phases, setPhases] = useState<Record<Tier, Phase>>({ centre: 0, inner: 0, outer: 0 });

  // Lineup in the requested order, then any other active barber (so a new barber is never left out).
  const listed = order.map((slug) => barbers.find((b) => b.slug === slug)).filter((b): b is Barber => !!b);
  const lineup = [...listed, ...barbers.filter((b) => !order.includes(b.slug))];
  const mid = Math.floor((lineup.length - 1) / 2);
  const tierOf = (i: number): Tier => (i === mid ? "centre" : Math.abs(i - mid) === 1 ? "inner" : "outer");

  // After the lineup: 'out' fades the stage away, 'cards' shows the barber cards.
  const [stageState, setStageState] = useState<"lineup" | "out" | "cards">("lineup");

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStageState("cards");
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const play = () => {
      const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
      (["centre", "inner", "outer"] as Tier[]).forEach((tier) => {
        at(TIMELINE[tier].ghost, () => setPhases((p) => ({ ...p, [tier]: 1 })));
        at(TIMELINE[tier].solid, () => setPhases((p) => ({ ...p, [tier]: 2 })));
        at(TIMELINE[tier].cross, () => setPhases((p) => ({ ...p, [tier]: 3 })));
      });
      at(TIMELINE.out, () => setStageState("out"));
      at(TIMELINE.cards, () => setStageState("cards"));
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  if (!lineup.length) return null;

  if (stageState === "cards") {
    // Cards in the shop's order (Reda first, like every other page), rising one after another.
    return (
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-5 xl:gap-4">
        {barbers.map((b, i) => (
          <div key={b.id} className="h-auto w-[80%] shrink-0 snap-center animate-rise md:h-full md:w-auto" style={{ animationDelay: `${i * 120}ms` }}>
            <BarberCard barber={b} t={t} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div ref={stage} className={clsx("relative transition-all duration-500", stageState === "out" && "scale-[0.97] opacity-0")}>
      {/* Stage: gold "pitch" lines + spotlight */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[18%] h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      <div className="pointer-events-none absolute left-1/2 top-[8%] h-[70%] w-[min(520px,70%)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(201,154,53,0.18),transparent_65%)]" />

      {/* Height follows the width up to lg, so all five photos fit side by side on phones and tablets */}
      <div className="relative mx-auto flex h-[60vw] max-h-[460px] max-w-6xl items-end justify-center lg:h-[560px] lg:max-h-none">
        {lineup.map((b, i) => {
          const tier = tierOf(i);
          return <Player key={b.id} barber={b} phase={phases[tier]} tier={tier} side={i < mid ? "left" : i > mid ? "right" : "centre"} />;
        })}
      </div>
    </div>
  );
}

function Player({ barber, phase, side, tier }: { barber: Barber; phase: Phase; side: "left" | "centre" | "right"; tier: Tier }) {
  const centre = tier === "centre";
  const outer = tier === "outer";
  // Ghost entrance comes from the outside edge, like the TV line-up.
  const from = side === "left" ? "-translate-x-6" : side === "right" ? "translate-x-6" : "-translate-x-4";
  const crossed = phase >= 3;
  const hasIntro = !!barber.introPhotoUrl;

  return (
    <Link
      href={`/barbiers/${barber.slug}`}
      aria-label={barber.name}
      className={clsx(
        "group relative flex h-full flex-col items-center justify-end",
        // Overlapping like a formation: centre in front, outer barbers behind and a little lower.
        centre ? "z-30 w-[27%]" : outer ? "z-10 mb-[1.5%] w-[22%]" : "z-20 w-[24%]",
        side === "left" && (outer ? "-me-[2%]" : "-me-[5%]"),
        side === "right" && (outer ? "-ms-[2%]" : "-ms-[5%]"),
      )}
    >
      {/* Soft stage glow behind the barber on hover */}
      {phase >= 2 && <Spotlight />}
      <div
        className={clsx(
          "relative w-full transition-all ease-out",
          // Ziko's photo is framed tighter, so he gets a slightly taller box to match Reda's height.
          centre ? "h-[92%]" : outer ? "h-[75%]" : barber.slug === "ziko" ? "h-[86%]" : "h-[80%]",
          phase === 0 && `opacity-0 ${from} blur-sm duration-0`,
          phase === 1 && "translate-x-0 opacity-40 blur-[2px] brightness-150 duration-500",
          phase >= 2 && "translate-x-0 opacity-100 blur-0 brightness-100 duration-500",
          // Without an "arms relaxed" photo, the arm cross becomes a short settle into pose.
          phase === 2 && !hasIntro && "scale-[1.04]",
          crossed && "scale-100 duration-700",
        )}
      >
        {/* Ghost trail during the entrance */}
        {phase === 1 && (
          <Image src={barber.lineupPhotoUrl ?? barber.photoUrl!} alt="" aria-hidden width={800} height={1100} sizes="25vw" className={clsx("absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 opacity-30", side === "right" ? "ms-4" : "-ms-4")} />
        )}
        {hasIntro && (
          <Image
            src={barber.introPhotoUrl!}
            alt=""
            aria-hidden
            width={800}
            height={1100}
            sizes="(min-width: 1024px) 25vw, 30vw"
            className={clsx("absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 transition-opacity duration-300", crossed ? "opacity-0" : "opacity-100")}
          />
        )}
        <Image
          src={barber.lineupPhotoUrl ?? barber.photoUrl!}
          alt={barber.name}
          width={800}
          height={1100}
          sizes="(min-width: 1024px) 25vw, 30vw"
          className={clsx(
            "absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)] transition duration-300 group-hover:brightness-110",
            hasIntro && !crossed ? "opacity-0" : "opacity-100",
          )}
        />
      </div>

      {/* Gold name plate */}
      <span
        className={clsx(
          "absolute bottom-[4%] z-40 whitespace-nowrap rounded-sm border border-gold-light/60 bg-gradient-to-b from-gold-light via-gold to-gold-dark px-2 py-1 font-display font-semibold uppercase tracking-[0.2em] text-ink shadow-[0_8px_24px_-6px_rgba(201,154,53,0.6)] transition-all duration-500 sm:px-5 sm:py-1.5 lg:px-7 lg:py-2",
          // Small screens: the outer plates sit toward the outside so the inner barbers don't cover them.
          outer && (side === "left" ? "max-lg:left-0" : "max-lg:right-0"),
          centre ? "text-[10px] tracking-[0.15em] sm:text-base lg:text-xl" : outer ? "text-[8px] tracking-[0.12em] sm:text-xs lg:text-base" : "text-[9px] tracking-[0.12em] sm:text-sm lg:text-lg",
          phase >= 2 ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        )}
      >
        {barber.name}
      </span>
    </Link>
  );
}
