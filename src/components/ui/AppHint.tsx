"use client";
import { useEffect, useState } from "react";
import { AddToHome } from "@/components/loyalty/AddToHome";
import { useI18n } from "@/lib/i18n/client";

/** Fired by the staff menu entry to bring the staff box back after it was closed. */
export const STAFF_APP_EVENT = "bt-staff-app";
const KEY = { staff: "bt_staff_app_closed", site: "bt_site_app_closed" };

/** "Add to my home screen" box for the staff area or the public site, on phones only; stays closed once closed. */
export function AppHint({ kind }: { kind: "staff" | "site" }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      setOpen(localStorage.getItem(KEY[kind]) !== "1");
    } catch {
      setOpen(true);
    }
    if (kind !== "staff") return;
    const show = () => {
      setOpen(true);
      setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
    };
    window.addEventListener(STAFF_APP_EVENT, show);
    return () => window.removeEventListener(STAFF_APP_EVENT, show);
  }, [kind]);

  if (!open) return null;
  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY[kind], "1");
    } catch {
      // Private browsing: the box simply comes back next time.
    }
  };
  return <AddToHome texts={kind === "staff" ? t.dash.app : t.siteApp} onClose={close} className={kind === "staff" ? "mx-auto mb-6 max-w-xl" : "mx-auto mt-10 max-w-xl"} />;
}
