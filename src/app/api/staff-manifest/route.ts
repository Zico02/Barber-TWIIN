import { NextResponse } from "next/server";

/** Web-app manifest of the staff area: the home-screen icon opens the dashboard (or the login page). */
export function GET() {
  const icon = (file: string, sizes: string, purpose: string) => ({ src: `/images/app/${file}`, sizes, type: "image/png", purpose });
  return NextResponse.json(
    {
      id: "/dashboard",
      name: "Barber TWIIN — Espace pro",
      short_name: "TWIIN Pro",
      start_url: "/dashboard",
      scope: "/",
      display: "standalone",
      background_color: "#050505",
      theme_color: "#050505",
      icons: [icon("pro-192.png", "192x192", "any"), icon("pro-512.png", "512x512", "any"), icon("pro-maskable-512.png", "512x512", "maskable")],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
