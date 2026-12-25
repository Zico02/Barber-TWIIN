"use client";
import { useEffect } from "react";

/**
 * Opening a link like /#barbiers (the shop's QR code poster) lands on that section.
 * The browser's own jump happens before images and fonts settle, so it is repeated briefly.
 */
export function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const go = () => document.getElementById(id)?.scrollIntoView({ block: "start" });
    const timers = [60, 400, 1200].map((ms) => setTimeout(go, ms));
    // Stop correcting as soon as the visitor scrolls by themselves.
    const stop = () => timers.forEach(clearTimeout);
    window.addEventListener("wheel", stop, { once: true, passive: true });
    window.addEventListener("touchmove", stop, { once: true, passive: true });
    return () => {
      stop();
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
    };
  }, []);
  return null;
}
