"use client";
import { useEffect, useState } from "react";
import { Check, EllipsisVertical, Globe, Share, Smartphone, SquarePlus, X } from "lucide-react";
import clsx from "clsx";
import { useI18n } from "@/lib/i18n/client";

/** The icon to look for at each step (same order as the texts in loyalty.home). */
const STEP_ICONS = { ios: [Globe, Share, SquarePlus, Check], android: [EllipsisVertical, SquarePlus, Check] };

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** Points the page (URL + manifest) at the open card, so the home-screen icon opens that card. */
export function linkCardToPage(code: string | null) {
  window.history.replaceState(null, "", code ? `/fidelite?carte=${code}` : "/fidelite");
  let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!link) {
    if (!code) return;
    link = document.createElement("link");
    link.rel = "manifest";
    document.head.appendChild(link);
  }
  const href = code ? `/api/card-manifest?carte=${code}` : "/api/card-manifest";
  if (link.getAttribute("href") !== href) link.setAttribute("href", href);
}

type Texts = { title: string; text: string; button: string; firstTime: string; done: string };

/**
 * "Add to my home screen": one-tap install on Android when the browser offers it, simple steps otherwise.
 * `texts` replaces the loyalty-card wording (staff area); `onClose` adds a close button.
 */
export function AddToHome({ texts, onClose, className }: { texts?: Texts; onClose?: () => void; className?: string }) {
  const { t } = useI18n();
  const H = { ...t.loyalty.home, ...texts };
  const [platform, setPlatform] = useState<"ios" | "android" | null>(null);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [steps, setSteps] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    if (nav.standalone || window.matchMedia("(display-mode: standalone)").matches) return; // already opened from the icon
    const ua = navigator.userAgent;
    if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) setPlatform("ios");
    else if (/android/i.test(ua)) setPlatform("android");
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setDone(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!platform) return null;

  const add = async () => {
    if (!prompt) return setSteps((v) => !v);
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null); // a prompt can only be used once
    if (outcome === "accepted") setDone(true);
  };

  return (
    <div className={clsx("card relative p-5 text-center", className)} data-add-home>
      {onClose && (
        <button className="absolute end-1 top-1 flex h-11 w-11 items-center justify-center text-ivory-muted hover:text-ivory" onClick={onClose} aria-label={t.common.close}>
          <X className="h-5 w-5" />
        </button>
      )}
      <p className="font-serif text-xl text-gold-light">{H.title}</p>
      <p className="mt-1 text-sm text-ivory-muted">{H.text}</p>
      {done ? (
        <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold-light">
          <Check className="h-4 w-4" /> {H.done}
        </p>
      ) : (
        <button className="btn-gold mt-4 w-full" onClick={add} aria-expanded={prompt ? undefined : steps}>
          <Smartphone className="h-4 w-4" /> {H.button}
        </button>
      )}
      {steps && !done && (
        <div className="mt-4 text-start">
          <ol className="space-y-3">
            {H[platform].map((s, i) => {
              const Icon = STEP_ICONS[platform][i];
              return (
              <li key={s} className="flex items-center gap-3 text-sm text-ivory">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/60 text-xs font-semibold text-gold-light">{i + 1}</span>
                <span className="flex-1">{s}</span>
                {Icon && (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ivory text-ink" aria-hidden>
                    <Icon className="h-6 w-6" />
                  </span>
                )}
              </li>
              );
            })}
          </ol>
          <p className="mt-4 border-t border-hair pt-3 text-xs text-ivory-muted">{H.other}</p>
        </div>
      )}
      {(steps || done) && <p className="mt-2 text-start text-xs text-ivory-muted">{H.firstTime}</p>}
    </div>
  );
}
