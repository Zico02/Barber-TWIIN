"use client";
import { useEffect, useState } from "react";
import { AddToHome } from "@/components/loyalty/AddToHome";
import { useI18n } from "@/lib/i18n/client";

/** Fired by the menu entry to bring the box back after it was closed. */
export const STAFF_APP_EVENT = "bt-staff-app";
const KEY = "bt_staff_app_closed";

/** "Add the staff area to my home screen", on phones only; stays closed once closed. */
export function StaffAppHint() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      setOpen(localStorage.getItem(KEY) !== "1");
    } catch {
      setOpen(true);
    }
    const show = () => {
      setOpen(true);
      setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
    };
    window.addEventListener(STAFF_APP_EVENT, show);
    return () => window.removeEventListener(STAFF_APP_EVENT, show);
  }, []);

  if (!open) return null;
  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Private browsing: the box simply comes back next time.
    }
  };
  return (
    <AddToHome texts={t.dash.app} onClose={close} className="mx-auto mb-6 max-w-xl" />
  );
}
