/** Loyalty card code found in a scanned QR code: our own card link (…?carte=TW-XXXXX) or the bare code. */
export function cardCodeFromScan(text: string): string | null {
  const s = text.trim();
  const m = /^(TW-[A-Z0-9]{5})$/i.exec(s) ?? /[?&]carte=(TW-[A-Z0-9]{5})(?:[&#]|$)/i.exec(s);
  return m ? m[1]!.toUpperCase() : null;
}
