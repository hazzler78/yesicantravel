import type {
  FlightLeg,
  FlightOffer,
  LiteApiFlightJourney,
  LiteApiFlightSegment,
} from "./types";

function flightNumberFor(segment: LiteApiFlightSegment): string | undefined {
  const code = segment.carrier?.marketingCode ?? "";
  const number = segment.flight?.marketingNumber;
  if (!number) return undefined;
  return `${code}${number}`;
}

function elapsedMinutes(segments: LiteApiFlightSegment[]): number | undefined {
  if (!segments.length) return undefined;
  const firstDep = segments[0]?.departureTime;
  const lastArr = segments[segments.length - 1]?.arrivalTime;
  if (firstDep && lastArr) {
    const ms = new Date(lastArr).getTime() - new Date(firstDep).getTime();
    if (Number.isFinite(ms) && ms > 0) return Math.round(ms / 60_000);
  }
  const total = segments.reduce((sum, segment) => sum + (segment.duration?.minutes ?? 0), 0);
  return total > 0 ? total : undefined;
}

function stopCount(segments: LiteApiFlightSegment[]): number {
  return Math.max(
    0,
    segments.reduce((sum, segment) => sum + (segment.stopCount ?? 0), 0) + (segments.length - 1),
  );
}

function mapLeg(segments: LiteApiFlightSegment[], fallbackDate: string): FlightLeg | null {
  if (!segments.length) return null;
  const first = segments[0]!;
  const last = segments[segments.length - 1]!;
  const flightNumbers = segments
    .map(flightNumberFor)
    .filter((value): value is string => Boolean(value));

  return {
    airlineName: first.carrier?.marketingName || first.carrier?.marketingCode || "Airline",
    airlineCode: first.carrier?.marketingCode,
    airlineLogo: first.carrier?.marketingLogo,
    flightNumber: flightNumbers[0],
    flightNumbers,
    originCode: first.originCode || "???",
    destinationCode: last.destinationCode || "???",
    originName: first.originName,
    destinationName: last.destinationName,
    departAt: first.departureTime || `${fallbackDate}T00:00:00`,
    arriveAt: last.arrivalTime || first.departureTime || `${fallbackDate}T00:00:00`,
    durationMinutes: elapsedMinutes(segments),
    stops: stopCount(segments),
  };
}

/**
 * Map a LiteAPI journey to a display offer.
 * Round-trips keep inbound segments so the return leg is shown with the outbound.
 * Duration is per leg — never LiteAPI totalDuration, which sums out + home.
 */
export function mapJourneyToOffer(
  journey: LiteApiFlightJourney,
  departDate: string,
  returnDate?: string,
): FlightOffer | null {
  const offer = journey.cheapestOffer ?? journey.offers?.[0];
  const segments = journey.segments ?? [];
  if (!offer?.offerId || !segments.length) return null;

  const price = offer.pricing?.display?.total;
  const currency = offer.pricing?.display?.currency ?? "EUR";
  if (typeof price !== "number" || !Number.isFinite(price)) return null;

  const outboundSegments = segments.filter(
    (segment) => !segment.direction || segment.direction === "OUTBOUND",
  );
  const inboundSegments = segments.filter((segment) => segment.direction === "INBOUND");
  const outbound = mapLeg(outboundSegments.length ? outboundSegments : segments, departDate);
  if (!outbound) return null;

  const inbound =
    inboundSegments.length > 0
      ? mapLeg(inboundSegments, returnDate ?? departDate) ?? undefined
      : undefined;

  return {
    offerId: offer.offerId,
    price,
    currency,
    fareFamily: offer.fare?.family || offer.segmentFares?.[0]?.fareFamily,
    cabin: offer.segmentFares?.[0]?.cabin,
    outbound,
    inbound,
  };
}
