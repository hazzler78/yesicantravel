import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapJourneyToOffer } from "./mapJourney";
import type { LiteApiFlightJourney } from "./types";

const oneWay: LiteApiFlightJourney = {
  cheapestOffer: {
    offerId: "offer-1",
    pricing: { display: { total: 99.9, currency: "EUR" } },
    fare: { family: "Standard" },
    segmentFares: [{ cabin: "Economy", fareFamily: "Standard" }],
  },
  totalDuration: { minutes: 160 },
  segments: [
    {
      direction: "OUTBOUND",
      originCode: "ARN",
      destinationCode: "CDG",
      originName: "Stockholm-Arlanda Airport",
      destinationName: "Charles de Gaulle International Airport",
      departureTime: "2027-03-15T09:00:00",
      arrivalTime: "2027-03-15T11:40:00",
      stopCount: 0,
      duration: { minutes: 160 },
      carrier: { marketingCode: "SK", marketingName: "SAS", marketingLogo: "https://example.test/SK.png" },
      flight: { marketingNumber: "573" },
    },
  ],
};

const roundTrip: LiteApiFlightJourney = {
  cheapestOffer: {
    offerId: "offer-rt",
    pricing: { display: { total: 238.23, currency: "EUR" } },
    fare: { family: "Standard" },
    segmentFares: [{ cabin: "Economy" }],
  },
  totalDuration: { minutes: 310 },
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

describe("mapJourneyToOffer", () => {
  it("maps a one-way journey from LiteAPI totals", () => {
    const mapped = mapJourneyToOffer(oneWay, "2027-03-15");
    assert.ok(mapped);
    assert.equal(mapped.price, 99.9);
    assert.equal(mapped.outbound.flightNumber, "SK573");
    assert.equal(mapped.outbound.durationMinutes, 160);
    assert.equal(mapped.inbound, undefined);
    assert.equal(mapped.cabin, "Economy");
  });

  it("keeps inbound segments on a round-trip instead of dropping them", () => {
    const mapped = mapJourneyToOffer(roundTrip, "2027-03-15", "2027-03-22");
    assert.ok(mapped);
    assert.equal(mapped.outbound.destinationCode, "CDG");
    assert.equal(mapped.inbound?.originCode, "CDG");
    assert.equal(mapped.inbound?.destinationCode, "ARN");
    assert.equal(mapped.inbound?.flightNumber, "SK574");
    assert.equal(mapped.outbound.durationMinutes, 160);
    assert.equal(mapped.inbound?.durationMinutes, 150);
  });

  it("returns null when LiteAPI omits a usable total", () => {
    const mapped = mapJourneyToOffer(
      {
        ...oneWay,
        cheapestOffer: { offerId: "offer-1", pricing: { display: { currency: "EUR" } } },
      },
      "2027-03-15",
    );
    assert.equal(mapped, null);
  });
});
