import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { selectDiverseFlightOffers } from "./selectOffers";
import type { FlightOffer } from "./types";

function offer(partial: {
  offerId: string;
  price: number;
  departAt: string;
  stops?: number;
  flightNumber?: string;
  durationMinutes?: number;
}): FlightOffer {
  return {
    offerId: partial.offerId,
    price: partial.price,
    currency: "EUR",
    outbound: {
      airlineName: "Test Air",
      airlineCode: "TA",
      flightNumber: partial.flightNumber ?? "TA100",
      flightNumbers: [partial.flightNumber ?? "TA100"],
      originCode: "ARN",
      destinationCode: "CDG",
      departAt: partial.departAt,
      arriveAt: partial.departAt,
      durationMinutes: partial.durationMinutes ?? 160,
      stops: partial.stops ?? 0,
    },
  };
}

describe("selectDiverseFlightOffers", () => {
  it("returns an empty list when there are no offers", () => {
    assert.deepEqual(selectDiverseFlightOffers([], 5), []);
  });

  it("deduplicates near-identical itineraries and keeps the cheapest first after sorting", () => {
    const selected = selectDiverseFlightOffers(
      [
        offer({ offerId: "a", price: 120, departAt: "2027-03-15T09:00:00", flightNumber: "SK573" }),
        offer({ offerId: "b", price: 120.2, departAt: "2027-03-15T09:00:00", flightNumber: "SK573" }),
        offer({ offerId: "c", price: 99, departAt: "2027-03-15T07:10:00", flightNumber: "AF1063" }),
      ],
      5,
    );

    assert.equal(selected.length, 2);
    assert.equal(selected[0]?.offerId, "c");
    assert.equal(selected[1]?.offerId, "a");
  });

  it("spreads results across price buckets and departure times", () => {
    const selected = selectDiverseFlightOffers(
      [
        offer({ offerId: "cheap-1", price: 100, departAt: "2027-03-15T08:00:00", flightNumber: "A1" }),
        offer({ offerId: "cheap-2", price: 110, departAt: "2027-03-15T08:00:00", flightNumber: "A2" }),
        offer({ offerId: "mid", price: 640, departAt: "2027-03-15T12:00:00", flightNumber: "B1" }),
        offer({ offerId: "late", price: 180, departAt: "2027-03-15T19:30:00", flightNumber: "C1" }),
        offer({ offerId: "stop", price: 150, departAt: "2027-03-15T10:00:00", flightNumber: "D1", stops: 1 }),
      ],
      3,
    );

    assert.equal(selected.length, 3);
    assert.equal(selected[0]?.offerId, "cheap-1");
    assert.ok(selected.some((item) => item.offerId === "mid"));
    assert.deepEqual(
      selected.map((item) => item.price),
      [...selected.map((item) => item.price)].sort((a, b) => a - b),
    );
  });
});
