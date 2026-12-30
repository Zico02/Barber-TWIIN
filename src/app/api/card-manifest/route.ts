import { NextResponse, type NextRequest } from "next/server";

/**
 * Web-app manifest for a client's loyalty card: the home-screen icon opens /fidelite with their card code.
 * The phone number is never put in it (the client types it once in the installed card).
 */
export function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("carte") ?? "";
  const code = /^TW-[A-Z0-9]{5}$/i.test(raw) ? raw.toUpperCase() : "";
  const icon = (file: string, sizes: string, purpose: string) => ({ src: `/images/app/${file}`, sizes, type: "image/png", purpose });
  return NextResponse.json(
    {
      id: "/fidelite",
      name: "Barber TWIIN — Carte fidélité",
      short_name: "Barber TWIIN",
      start_url: code ? `/fidelite?carte=${code}` : "/fidelite",
      scope: "/",
      display: "standalone",
      background_color: "#050505",
      theme_color: "#050505",
      icons: [icon("icon-192.png", "192x192", "any"), icon("icon-512.png", "512x512", "any"), icon("icon-maskable-512.png", "512x512", "maskable")],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
