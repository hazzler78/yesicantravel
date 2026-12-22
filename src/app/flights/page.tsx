import type { Metadata } from "next";
import Link from "next/link";
import { FlightsExplorer } from "@/components/flights/FlightsExplorer";

const BASE_URL = "https://yesicantravel.com";

export const metadata: Metadata = {
  title: "Flight search – Live fares for solo trips",
  description:
    "Search live flight fares for European and long-haul routes, then compare safer solo-friendly stays at your destination. Booking on Yes I Can Travel is coming soon.",
  openGraph: {
    title: "Flight search for solo trips",
    description:
      "Look up live flight fares, then explore safer stays at your destination. Search is for fare discovery while booking comes soon.",
    url: `${BASE_URL}/flights`,
  },
  alternates: { canonical: `${BASE_URL}/flights` },
};

export default function FlightsPage() {
  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
        <nav aria-label="Breadcrumb" className="mb-5 text-[0.8125rem] text-ink-muted">
          <Link href="/" className="underline-offset-4 hover:text-ink hover:underline">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-ink">Flights</span>
        </nav>

        <header className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal">
            Live fare discovery
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink md:text-4xl">
            Search flights
          </h1>
          <p className="mt-3 text-[0.9375rem] text-ink-muted md:text-base">
            Compare live airline prices for one-way and round-trip routes. You’ve got the itinerary —
            we’ll show the fares as they come back, then help you find a safer place to stay.
          </p>
        </header>

        <div className="mt-8">
          <FlightsExplorer />
        </div>
      </div>
    </div>
  );
}
