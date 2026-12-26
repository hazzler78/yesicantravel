import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { NextRequest } from "next/server";
import { GET, POST } from "../../app/api/flights/search/route";
import { searchFlights } from "./search";
import { validateFlightSearchInput } from "./validate";

const NOW = new Date("2026-12-21T12:00:00Z");

const oneWayJourney = {
  cheapestOffer: {
    offerId: "offer-live",
    pricing: { display: { total: 141.2, currency: "EUR" } },
    fare: { family: "Standard" },
    segmentFares: [{ cabin: "Economy", fareFamily: "Standard" }],
  },
  segments: [
    {
      direction: "OUTBOUND",
      originCode: "ARN",
      destinationCode: "CDG",
      departureTime: "2027-03-15T09:00:00",
      arrivalTime: "2027-03-15T11:40:00",
      stopCount: 0,
      carrier: { marketingCode: "SK", marketingName: "SAS" },
      flight: { marketingNumber: "573" },
    },
  ],
};

const roundTripJourney = {
  cheapestOffer: {
    offerId: "offer-rt",
    pricing: { display: { total: 238.23, currency: "EUR" } },
    fare: { family: "Standard" },
    segmentFares: [{ cabin: "Economy" }],
  },
  segments: [
    {
      direction: "OUTBOUND",
      originCode: "ARN",
      destinationCode: "CDG",
      departureTime: "2027-03-15T09:00:00",
      arrivalTime: "2027-03-15T11:40:00",
      stopCount: 0,
      carrier: { marketingCode: "SK", marketingName: "SAS" },
      flight: { marketingNumber: "573" },
    },
    {
      direction: "INBOUND",
      originCode: "CDG",
      destinationCode: "ARN",
      departureTime: "2027-03-22T12:25:00",
      arrivalTime: "2027-03-22T14:55:00",
      stopCount: 0,
      carrier: { marketingCode: "SK", marketingName: "SAS" },
      flight: { marketingNumber: "574" },
    },
  ],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("validateFlightSearchInput", () => {
  it("defaults currency to EUR and adults to 1", () => {
    const result = validateFlightSearchInput(
      { origin: "Stockholm", destination: "Paris", departDate: "2027-03-15" },
      NOW,
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.value.currency, "EUR");
    assert.equal(result.value.adults, 1);
    assert.equal(result.value.originCode, "STO");
    assert.equal(result.value.destinationCode, "PAR");
    assert.equal(result.value.tripType, "one-way");
  });

  it("rejects adults outside 1–6 and unknown airports", () => {
    const adults = validateFlightSearchInput(
      { origin: "ARN", destination: "CDG", departDate: "2027-03-15", adults: 9 },
      NOW,
    );
    assert.equal(adults.ok, false);
    if (adults.ok) return;
    assert.equal(adults.error, "validation_error");

    const unknown = validateFlightSearchInput(
      { origin: "Atlantis", destination: "Paris", departDate: "2027-03-15" },
      NOW,
    );
    assert.equal(unknown.ok, false);
    if (unknown.ok) return;
    assert.equal(unknown.error, "origin_unresolved");
  });

  it("asks for a city or airport when the query is a country", () => {
    const originCountry = validateFlightSearchInput(
      { origin: "USA", destination: "Paris", departDate: "2027-03-15" },
      NOW,
    );
    assert.equal(originCountry.ok, false);
    if (originCountry.ok) return;
    assert.equal(originCountry.error, "origin_unresolved");
    assert.match(originCountry.message, /city or airport rather than a country/i);
    assert.match(originCountry.message, /JFK|SFO/);

    const destinationCountry = validateFlightSearchInput(
      { origin: "ARN", destination: "United Kingdom", departDate: "2027-03-15" },
      NOW,
    );
    assert.equal(destinationCountry.ok, false);
    if (destinationCountry.ok) return;
    assert.equal(destinationCountry.error, "destination_unresolved");
    assert.match(destinationCountry.message, /city or airport rather than a country/i);
  });

  it("resolves San Fransisco to SFO", () => {
    const result = validateFlightSearchInput(
      { origin: "Stockholm", destination: "San Fransisco", departDate: "2027-03-15" },
      NOW,
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.value.destinationCode, "SFO");
  });
});

describe("searchFlights", () => {
  it("returns missing_liteapi_key without calling LiteAPI", async () => {
    let called = false;
    const result = await searchFlights(
      { origin: "ARN", destination: "CDG", departDate: "2027-03-15" },
      {
        apiKey: "",
        now: NOW,
        fetchFn: async () => {
          called = true;
          return jsonResponse({});
        },
      },
    );
    assert.equal(called, false);
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.error, "missing_liteapi_key");
  });

  it("maps a successful one-way search and sends the confirmed margin", async () => {
    let posted: Record<string, unknown> | undefined;
    const result = await searchFlights(
      {
        origin: "Stockholm",
        destination: "Paris",
        departDate: "2027-03-15",
        currency: "EUR",
        adults: 1,
      },
      {
        apiKey: "test-key",
        now: NOW,
        fetchFn: async (_url, init) => {
          posted = JSON.parse(String(init?.body)) as Record<string, unknown>;
          return jsonResponse({ data: [{ journeys: [oneWayJourney] }] });
        },
      },
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.origin.iata, "STO");
    assert.equal(result.destination.iata, "PAR");
    assert.equal(result.offers[0]?.price, 141.2);
    assert.equal(result.offers[0]?.outbound.flightNumber, "SK573");
    assert.deepEqual(posted?.margin, { rateSearch: 10, seats: 10, bags: 10 });
    assert.equal(Array.isArray(posted?.legs) && posted.legs.length, 1);
  });

  it("surfaces inbound legs on a round-trip search", async () => {
    const result = await searchFlights(
      {
        origin: "ARN",
        destination: "CDG",
        departDate: "2027-03-15",
        returnDate: "2027-03-22",
      },
      {
        apiKey: "test-key",
        now: NOW,
        fetchFn: async (_url, init) => {
          const body = JSON.parse(String(init?.body)) as { legs: unknown[] };
          assert.equal(body.legs.length, 2);
          return jsonResponse({ data: [{ journeys: [roundTripJourney] }] });
        },
      },
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.tripType, "round-trip");
    assert.equal(result.offers[0]?.inbound?.flightNumber, "SK574");
    assert.equal(result.offers[0]?.inbound?.destinationCode, "ARN");
  });

  it("retries without margin when LiteAPI rejects per-request markup", async () => {
    const bodies: Array<Record<string, unknown>> = [];
    const result = await searchFlights(
      { origin: "ARN", destination: "CDG", departDate: "2027-03-15" },
      {
        apiKey: "test-key",
        now: NOW,
        fetchFn: async (_url, init) => {
          const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
          bodies.push(body);
          if (body.margin) {
            return jsonResponse(
              { error: { message: "Flight margin editing is not enabled" } },
              400,
            );
          }
          return jsonResponse({ data: [{ journeys: [oneWayJourney] }] });
        },
      },
    );
    assert.equal(bodies.length, 2);
    assert.ok(bodies[0]?.margin);
    assert.equal(bodies[1]?.margin, undefined);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.marginFallback, true);
    assert.equal(result.offers[0]?.price, 141.2);
  });

  it("returns timeout, api_error, and no_flights without inventing prices", async () => {
    const timeout = await searchFlights(
      { origin: "ARN", destination: "CDG", departDate: "2027-03-15" },
      {
        apiKey: "test-key",
        now: NOW,
        fetchFn: async () => {
          const error = new Error("aborted");
          error.name = "AbortError";
          throw error;
        },
      },
    );
    assert.equal(timeout.ok, false);
    if (!timeout.ok) assert.equal(timeout.error, "timeout");

    const apiError = await searchFlights(
      { origin: "ARN", destination: "CDG", departDate: "2027-03-15" },
      {
        apiKey: "test-key",
        now: NOW,
        fetchFn: async () => jsonResponse({ error: { message: "upstream failed" } }, 502),
      },
    );
    assert.equal(apiError.ok, false);
    if (!apiError.ok) {
      assert.equal(apiError.error, "api_error");
      assert.deepEqual(apiError.offers, []);
    }

    const empty = await searchFlights(
      { origin: "ARN", destination: "CDG", departDate: "2027-03-15" },
      {
        apiKey: "test-key",
        now: NOW,
        fetchFn: async () => jsonResponse({ data: [{ journeys: [] }] }),
      },
    );
    assert.equal(empty.ok, false);
    if (!empty.ok) {
      assert.equal(empty.error, "no_flights");
      assert.deepEqual(empty.offers, []);
    }
  });
});

describe("POST/GET /api/flights/search", () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.LITEAPI_KEY;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.LITEAPI_KEY;
    else process.env.LITEAPI_KEY = originalKey;
  });

  it("returns 400 for invalid JSON and unresolved airports", async () => {
    const invalid = await POST(
      new NextRequest("http://localhost/api/flights/search", {
        method: "POST",
        body: "not-json",
        headers: { "content-type": "application/json" },
      }),
    );
    assert.equal(invalid.status, 400);

    process.env.LITEAPI_KEY = "test-key";
    const unresolved = await POST(
      new NextRequest("http://localhost/api/flights/search", {
        method: "POST",
        body: JSON.stringify({
          origin: "Atlantis",
          destination: "Paris",
          departDate: "2027-03-15",
        }),
        headers: { "content-type": "application/json" },
      }),
    );
    assert.equal(unresolved.status, 400);
    const payload = (await unresolved.json()) as { error: string; offers: unknown[] };
    assert.equal(payload.error, "origin_unresolved");
    assert.deepEqual(payload.offers, []);

    const country = await POST(
      new NextRequest("http://localhost/api/flights/search", {
        method: "POST",
        body: JSON.stringify({
          origin: "USA",
          destination: "Paris",
          departDate: "2027-03-15",
        }),
        headers: { "content-type": "application/json" },
      }),
    );
    assert.equal(country.status, 400);
    const countryPayload = (await country.json()) as { error: string; message: string; offers: unknown[] };
    assert.equal(countryPayload.error, "origin_unresolved");
    assert.match(countryPayload.message, /city or airport rather than a country/i);
    assert.deepEqual(countryPayload.offers, []);
  });

  it("maps a mocked LiteAPI payload through the route", async () => {
    process.env.LITEAPI_KEY = "test-key";
    globalThis.fetch = (async () =>
      jsonResponse({ data: [{ journeys: [roundTripJourney] }] })) as typeof fetch;

    const response = await GET(
      new NextRequest(
        "http://localhost/api/flights/search?origin=ARN&destination=CDG&departDate=2027-03-15&returnDate=2027-03-22&adults=2&currency=SEK",
      ),
    );
    assert.equal(response.status, 200);
    const payload = (await response.json()) as {
      ok: boolean;
      currency: string;
      offers: Array<{ inbound?: { flightNumber?: string }; price: number }>;
    };
    assert.equal(payload.ok, true);
    assert.equal(payload.currency, "SEK");
    assert.equal(payload.offers[0]?.price, 238.23);
    assert.equal(payload.offers[0]?.inbound?.flightNumber, "SK574");
  });
});
