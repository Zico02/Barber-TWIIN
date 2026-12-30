import { NextResponse } from "next/server";

/** Web-app manifest of the public site: the home-screen icon opens the animated barbers section, ready to book. */
export function GET() {
  const icon = (file: string, sizes: string, purpose: string) => ({ src: `/images/app/${file}`, sizes, type: "image/png", purpose });
  return NextResponse.json(
    {
      id: "/",
      name: "Barber TWIIN",
      short_name: "Barber TWIIN",
      start_url: "/#barbiers",
      scope: "/",
      display: "standalone",
      background_color: "#050505",
      theme_color: "#050505",
      icons: [icon("site-192.png", "192x192", "any"), icon("site-512.png", "512x512", "any"), icon("site-maskable-512.png", "512x512", "maskable")],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
