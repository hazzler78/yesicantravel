import { isCurrencyCode, normalizeCurrency, type CurrencyCode } from "@/lib/currency";
import { COUNTRY_PLACE_HINT } from "./countries";
import { resolveFlightPlace } from "./iata";
import {
  FLIGHT_SEARCH_MAX_ADULTS,
  FLIGHT_SEARCH_MIN_ADULTS,
  type FlightSearchFailure,
  type FlightSearchInput,
  type ResolvedFlightSearch,
} from "./types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SEARCH_MONTHS_AHEAD = 11;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function todayUtcIso(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function addUtcMonths(isoDate: string, months: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

function fail(
  error: FlightSearchFailure["error"],
  message: string,
  extras: Partial<FlightSearchFailure> = {},
): FlightSearchFailure {
  return { ok: false, error, message, offers: [], ...extras };
}

function parseAdults(value: FlightSearchInput["adults"]): number | null {
  if (value == null || value === "") return 1;
  const numeric = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(numeric)) return null;
  if (numeric < FLIGHT_SEARCH_MIN_ADULTS || numeric > FLIGHT_SEARCH_MAX_ADULTS) return null;
  return numeric;
}

export function validateFlightSearchInput(
  input: FlightSearchInput,
  now = new Date(),
): { ok: true; value: ResolvedFlightSearch } | FlightSearchFailure {
  const originQuery = input.origin?.trim() ?? "";
  const destinationQuery = input.destination?.trim() ?? "";
  const departDate = input.departDate?.trim() ?? "";
  const returnDateRaw = input.returnDate?.trim() ?? "";

  if (!originQuery) {
    return fail("validation_error", "Enter a departure city or 3-letter airport code.");
  }
  if (!destinationQuery) {
    return fail("validation_error", "Enter a destination city or 3-letter airport code.");
  }
  if (!departDate) {
    return fail("validation_error", "Choose a departure date.");
  }
  if (!isIsoDate(departDate)) {
    return fail("validation_error", "Departure date must be a real calendar date (YYYY-MM-DD).");
  }

  const today = todayUtcIso(now);
  if (departDate < today) {
    return fail("validation_error", "Departure date cannot be in the past.");
  }
  if (departDate > addUtcMonths(today, MAX_SEARCH_MONTHS_AHEAD)) {
    return fail(
      "validation_error",
      "Flight search currently covers dates up to 11 months from today.",
    );
  }

  let returnDate: string | undefined;
  if (returnDateRaw) {
    if (!isIsoDate(returnDateRaw)) {
      return fail("validation_error", "Return date must be a real calendar date (YYYY-MM-DD).");
    }
    if (returnDateRaw < departDate) {
      return fail("validation_error", "Return date must be on or after the departure date.");
    }
    if (returnDateRaw > addUtcMonths(today, MAX_SEARCH_MONTHS_AHEAD)) {
      return fail(
        "validation_error",
        "Flight search currently covers dates up to 11 months from today.",
      );
    }
    returnDate = returnDateRaw;
  }

  const adults = parseAdults(input.adults);
  if (adults == null) {
    return fail(
      "validation_error",
      `Travellers must be a whole number from ${FLIGHT_SEARCH_MIN_ADULTS} to ${FLIGHT_SEARCH_MAX_ADULTS}.`,
    );
  }

  const currencyRaw = input.currency?.trim();
  let currency: CurrencyCode;
  if (!currencyRaw) {
    currency = normalizeCurrency(undefined);
  } else if (isCurrencyCode(currencyRaw.toUpperCase())) {
    currency = currencyRaw.toUpperCase() as CurrencyCode;
  } else {
    return fail("validation_error", "Currency must be EUR, SEK, USD, or GBP.");
  }

  const originPlace = resolveFlightPlace(originQuery);
  if (originPlace.status === "country") {
    return fail(
      "origin_unresolved",
      `“${originQuery}” is a country. ${COUNTRY_PLACE_HINT}`,
      { origin: { query: originQuery } },
    );
  }
  if (originPlace.status !== "resolved") {
    return fail(
      "origin_unresolved",
      `We couldn’t map “${originQuery}” to an airport. Try a city name or 3-letter code (for example Stockholm or ARN).`,
      { origin: { query: originQuery } },
    );
  }
  const originCode = originPlace.code;

  const destinationPlace = resolveFlightPlace(destinationQuery);
  if (destinationPlace.status === "country") {
    return fail(
      "destination_unresolved",
      `“${destinationQuery}” is a country. ${COUNTRY_PLACE_HINT}`,
      {
        origin: { query: originQuery, iata: originCode },
        destination: { query: destinationQuery },
      },
    );
  }
  if (destinationPlace.status !== "resolved") {
    return fail(
      "destination_unresolved",
      `We couldn’t map “${destinationQuery}” to an airport. Try a city name or 3-letter code (for example Paris or CDG).`,
      {
        origin: { query: originQuery, iata: originCode },
        destination: { query: destinationQuery },
      },
    );
  }
  const destinationCode = destinationPlace.code;

  if (originCode === destinationCode) {
    return fail("validation_error", "Origin and destination need to be different airports or cities.");
  }

  return {
    ok: true,
    value: {
      originQuery,
      destinationQuery,
      originCode,
      destinationCode,
      departDate,
      returnDate,
      adults,
      currency,
      tripType: returnDate ? "round-trip" : "one-way",
    },
  };
}
