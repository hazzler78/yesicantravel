import type { FlightOffer } from "./types";

/**
 * LiteAPI often returns many cheapest journeys at the exact same total (same fare
 * family / markup). Sorting by price alone then slicing the top results looks broken.
 * Deduplicate near-identical itineraries, then pick a diverse set across price,
 * departure time, and stop count.
 */
export function selectDiverseFlightOffers(offers: FlightOffer[], limit: number): FlightOffer[] {
  if (!offers.length || limit <= 0) return [];

  const deduped: FlightOffer[] = [];
  const seen = new Set<string>();
  const sorted = [...offers].sort(
    (a, b) =>
      a.price - b.price ||
      (a.outbound.durationMinutes ?? 9_999) - (b.outbound.durationMinutes ?? 9_999) ||
      a.outbound.stops - b.outbound.stops,
  );

  for (const offer of sorted) {
    const key = [
      offer.outbound.flightNumber ?? offer.outbound.airlineCode ?? "",
      offer.outbound.departAt.slice(0, 16),
      offer.inbound?.departAt.slice(0, 16) ?? "",
      Math.round(offer.price),
      offer.outbound.stops,
    ].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(offer);
  }

  const selected: FlightOffer[] = [];
  const usedDepart = new Set<string>();
  const usedPriceBucket = new Set<number>();

  const take = (offer: FlightOffer) => {
    if (selected.length >= limit) return;
    if (
      selected.some(
        (existing) =>
          existing.offerId === offer.offerId &&
          existing.outbound.departAt === offer.outbound.departAt,
      )
    ) {
      return;
    }
    selected.push(offer);
    usedDepart.add(offer.outbound.departAt.slice(0, 16));
    usedPriceBucket.add(Math.round(offer.price / 500) * 500);
  };

  if (deduped[0]) take(deduped[0]);

  for (const offer of deduped) {
    if (selected.length >= limit) break;
    const bucket = Math.round(offer.price / 500) * 500;
    if (usedPriceBucket.has(bucket)) continue;
    take(offer);
  }

  for (const offer of deduped) {
    if (selected.length >= limit) break;
    const dep = offer.outbound.departAt.slice(0, 16);
    if (usedDepart.has(dep)) continue;
    take(offer);
  }

  const byStops = [...deduped].sort(
    (a, b) => a.outbound.stops - b.outbound.stops || a.price - b.price,
  );
  for (const offer of byStops) {
    if (selected.length >= limit) break;
    take(offer);
  }

  for (const offer of deduped) {
    if (selected.length >= limit) break;
    take(offer);
  }

  return selected.sort((a, b) => a.price - b.price);
}
