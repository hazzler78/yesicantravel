export const FLIGHT_SEARCH_MIN_ADULTS = 1;
export const FLIGHT_SEARCH_MAX_ADULTS = 6;
export const FLIGHT_SEARCH_OFFER_LIMIT = 24;
export const FLIGHT_FETCH_TIMEOUT_MS = 25_000;
export const LITEAPI_FLIGHTS_RATES_URL = "https://api.liteapi.travel/v3.0/flights/rates";

export type FlightSearchErrorCode =
  | "missing_liteapi_key"
  | "validation_error"
  | "origin_unresolved"
  | "destination_unresolved"
  | "timeout"
  | "api_error"
  | "no_flights"
  | "search_failed";

export type FlightLeg = {
  airlineName: string;
  airlineCode?: string;
  airlineLogo?: string;
  flightNumber?: string;
  flightNumbers: string[];
  originCode: string;
  destinationCode: string;
  originName?: string;
  destinationName?: string;
  departAt: string;
  arriveAt: string;
  durationMinutes?: number;
  stops: number;
};

export type FlightOffer = {
  offerId: string;
  price: number;
  currency: string;
  fareFamily?: string;
  cabin?: string;
  outbound: FlightLeg;
  inbound?: FlightLeg;
};

export type FlightSearchInput = {
  origin?: string | null;
  destination?: string | null;
  departDate?: string | null;
  returnDate?: string | null;
  adults?: number | string | null;
  currency?: string | null;
};

export type ResolvedFlightSearch = {
  originQuery: string;
  destinationQuery: string;
  originCode: string;
  destinationCode: string;
  departDate: string;
  returnDate?: string;
  adults: number;
  currency: string;
  tripType: "one-way" | "round-trip";
};

export type FlightSearchSuccess = {
  ok: true;
  origin: { query: string; iata: string };
  destination: { query: string; iata: string };
  departDate: string;
  returnDate?: string;
  adults: number;
  currency: string;
  tripType: "one-way" | "round-trip";
  offers: FlightOffer[];
  offerCount: number;
  journeyCount: number;
  marginRequested: boolean;
  marginFallback: boolean;
};

export type FlightSearchFailure = {
  ok: false;
  error: FlightSearchErrorCode;
  message: string;
  offers: [];
  origin?: { query: string; iata?: string };
  destination?: { query: string; iata?: string };
  departDate?: string;
  returnDate?: string;
  adults?: number;
  currency?: string;
};

export type FlightSearchResponse = FlightSearchSuccess | FlightSearchFailure;

export type LiteApiFlightSegment = {
  departureTime?: string;
  arrivalTime?: string;
  originCode?: string;
  destinationCode?: string;
  originName?: string;
  destinationName?: string;
  direction?: "OUTBOUND" | "INBOUND" | string;
  stopCount?: number;
  duration?: { minutes?: number };
  carrier?: {
    marketingCode?: string;
    marketingName?: string;
    marketingLogo?: string;
  };
  flight?: { marketingNumber?: string };
};

export type LiteApiFlightOfferNode = {
  offerId?: string;
  pricing?: { display?: { total?: number; currency?: string; base?: number; taxes?: number } };
  fare?: { family?: string };
  segmentFares?: Array<{ cabin?: string; fareFamily?: string }>;
};

export type LiteApiFlightJourney = {
  segments?: LiteApiFlightSegment[];
  totalDuration?: { minutes?: number };
  cheapestOffer?: LiteApiFlightOfferNode;
  offers?: LiteApiFlightOfferNode[];
};

export type LiteApiFlightsPayload = {
  data?: Array<{ journeys?: LiteApiFlightJourney[] }>;
  error?: { message?: string; description?: string; code?: number };
};
