import { LITEAPI_FLIGHT_MARGIN } from "@/lib/pricing/flightMargins";
import { logFlightSearch } from "./log";
import { mapJourneyToOffer } from "./mapJourney";
import { selectDiverseFlightOffers } from "./selectOffers";
import {
  FLIGHT_FETCH_TIMEOUT_MS,
  FLIGHT_SEARCH_OFFER_LIMIT,
  LITEAPI_FLIGHTS_RATES_URL,
  type FlightSearchFailure,
  type FlightSearchInput,
  type FlightSearchResponse,
  type LiteApiFlightJourney,
  type LiteApiFlightsPayload,
  type ResolvedFlightSearch,
} from "./types";
import { validateFlightSearchInput } from "./validate";

export type FlightSearchDeps = {
  fetchFn?: typeof fetch;
  apiKey?: string;
  now?: Date;
};

type LiteApiLeg = {
  origin: string;
  destination: string;
  date: string;
  direction: "OUTBOUND" | "INBOUND";
};

function failure(
  error: FlightSearchFailure["error"],
  message: string,
  extras: Partial<FlightSearchFailure> = {},
): FlightSearchFailure {
  return { ok: false, error, message, offers: [], ...extras };
}

function resolvedExtras(resolved: ResolvedFlightSearch): Partial<FlightSearchFailure> {
  return {
    origin: { query: resolved.originQuery, iata: resolved.originCode },
    destination: { query: resolved.destinationQuery, iata: resolved.destinationCode },
    departDate: resolved.departDate,
    returnDate: resolved.returnDate,
    adults: resolved.adults,
    currency: resolved.currency,
  };
}

function buildLegs(resolved: ResolvedFlightSearch): LiteApiLeg[] {
  const legs: LiteApiLeg[] = [
    {
      origin: resolved.originCode,
      destination: resolved.destinationCode,
      date: resolved.departDate,
      direction: "OUTBOUND",
    },
  ];
  if (resolved.returnDate) {
    legs.push({
      origin: resolved.destinationCode,
      destination: resolved.originCode,
      date: resolved.returnDate,
      direction: "INBOUND",
    });
  }
  return legs;
}

function errorText(payload: LiteApiFlightsPayload): string {
  return `${payload.error?.message ?? ""} ${payload.error?.description ?? ""}`.trim();
}

function isMarginRejected(status: number, payload: LiteApiFlightsPayload): boolean {
  if (status < 400) return false;
  return /margin/i.test(errorText(payload));
}

async function postFlightRates(opts: {
  fetchFn: typeof fetch;
  apiKey: string;
  body: Record<string, unknown>;
}): Promise<{ response: Response; payload: LiteApiFlightsPayload; aborted: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FLIGHT_FETCH_TIMEOUT_MS);
  try {
    const response = await opts.fetchFn(LITEAPI_FLIGHTS_RATES_URL, {
      method: "POST",
      headers: {
        "X-API-Key": opts.apiKey,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(opts.body),
      signal: controller.signal,
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => ({}))) as LiteApiFlightsPayload;
    return { response, payload, aborted: false };
  } catch (error) {
    const aborted =
      (error instanceof Error && error.name === "AbortError") || controller.signal.aborted;
    if (aborted) {
      return {
        response: new Response(null, { status: 504 }),
        payload: {},
        aborted: true,
      };
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Live LiteAPI flight search. Search only — never verifies, prebooks, or books.
 * Prices come from LiteAPI totals; this module never invents a fare.
 */
export async function searchFlights(
  input: FlightSearchInput,
  deps: FlightSearchDeps = {},
): Promise<FlightSearchResponse> {
  const now = deps.now ?? new Date();
  const validated = validateFlightSearchInput(input, now);
  if (!validated.ok) {
    logFlightSearch("validation_failed", { error: validated.error });
    return validated;
  }

  const resolved = validated.value;
  const extras = resolvedExtras(resolved);
  const apiKey = deps.apiKey ?? process.env.LITEAPI_KEY;

  logFlightSearch("started", {
    origin: resolved.originCode,
    destination: resolved.destinationCode,
    departDate: resolved.departDate,
    returnDate: resolved.returnDate ?? null,
    adults: resolved.adults,
    currency: resolved.currency,
  });

  if (!apiKey) {
    logFlightSearch("failed", { reason: "missing_liteapi_key" });
    return failure(
      "missing_liteapi_key",
      "Flight search is not configured right now. Please try again later.",
      extras,
    );
  }

  const fetchFn = deps.fetchFn ?? fetch;
  const baseBody = {
    legs: buildLegs(resolved),
    adults: resolved.adults,
    currency: resolved.currency,
  };

  try {
    let marginRequested = true;
    let marginFallback = false;
    let result = await postFlightRates({
      fetchFn,
      apiKey,
      body: { ...baseBody, margin: { ...LITEAPI_FLIGHT_MARGIN } },
    });

    if (result.aborted) {
      logFlightSearch("timeout", { timeoutMs: FLIGHT_FETCH_TIMEOUT_MS });
      return failure(
        "timeout",
        `Flight search for ${resolved.originCode} → ${resolved.destinationCode} is taking too long. Try again, or try different dates.`,
        extras,
      );
    }

    if (!result.response.ok && isMarginRejected(result.response.status, result.payload)) {
      logFlightSearch("margin_fallback", {
        status: result.response.status,
        message: errorText(result.payload) || "margin rejected",
      });
      marginRequested = false;
      marginFallback = true;
      result = await postFlightRates({
        fetchFn,
        apiKey,
        body: baseBody,
      });
      if (result.aborted) {
        logFlightSearch("timeout", { timeoutMs: FLIGHT_FETCH_TIMEOUT_MS, retry: "without_margin" });
        return failure(
          "timeout",
          `Flight search for ${resolved.originCode} → ${resolved.destinationCode} is taking too long. Try again, or try different dates.`,
          extras,
        );
      }
    }

    if (!result.response.ok) {
      const status = result.response.status;
      const apiMessage = errorText(result.payload);
      logFlightSearch("api_error", { status, message: apiMessage || `HTTP ${status}` });
      const message =
        status === 401
          ? "Flight search is unavailable for this account right now."
          : status === 429
            ? "Flight search is busy. Please wait a moment and try again."
            : apiMessage
              ? `No live fares right now (${apiMessage}).`
              : `Flight search failed (${status}). Please try again.`;
      return failure("api_error", message, extras);
    }

    const journeys: LiteApiFlightJourney[] = (result.payload.data ?? []).flatMap(
      (block) => block.journeys ?? [],
    );
    const mapped = journeys
      .map((journey) => mapJourneyToOffer(journey, resolved.departDate, resolved.returnDate))
      .filter((offer): offer is NonNullable<typeof offer> => Boolean(offer));
    const offers = selectDiverseFlightOffers(mapped, FLIGHT_SEARCH_OFFER_LIMIT);

    logFlightSearch("completed", {
      origin: resolved.originCode,
      destination: resolved.destinationCode,
      journeyCount: journeys.length,
      mappedCount: mapped.length,
      offerCount: offers.length,
      marginRequested,
      marginFallback,
      displayedPrices: offers.map((offer) => offer.price),
    });

    if (!offers.length) {
      return failure(
        "no_flights",
        `No live fares came back for ${resolved.originCode} → ${resolved.destinationCode} on ${resolved.departDate}${
          resolved.returnDate ? `, returning ${resolved.returnDate}` : ""
        }. Try other dates or a nearby airport.`,
        extras,
      );
    }

    return {
      ok: true,
      origin: { query: resolved.originQuery, iata: resolved.originCode },
      destination: { query: resolved.destinationQuery, iata: resolved.destinationCode },
      departDate: resolved.departDate,
      returnDate: resolved.returnDate,
      adults: resolved.adults,
      currency: resolved.currency,
      tripType: resolved.tripType,
      offers,
      offerCount: offers.length,
      journeyCount: journeys.length,
      marginRequested,
      marginFallback,
    };
  } catch (error) {
    logFlightSearch("search_failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
    return failure(
      "search_failed",
      "Flight search hit a snag. Please try again or try different dates.",
      extras,
    );
  }
}

export function httpStatusForFlightSearch(result: FlightSearchResponse): number {
  if (result.ok) return 200;
  switch (result.error) {
    case "validation_error":
    case "origin_unresolved":
    case "destination_unresolved":
      return 400;
    case "missing_liteapi_key":
      return 503;
    case "timeout":
      return 504;
    case "no_flights":
      return 200;
    case "api_error":
    case "search_failed":
      return 502;
    default:
      return 500;
  }
}
