import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveIataCode } from "./iata";

describe("resolveIataCode", () => {
  it("uppercases a 3-letter airport or city code", () => {
    assert.equal(resolveIataCode("arn"), "ARN");
    assert.equal(resolveIataCode(" CDG "), "CDG");
  });

  it("maps city names, including Nordic spellings", () => {
    assert.equal(resolveIataCode("Stockholm"), "STO");
    assert.equal(resolveIataCode("Göteborg"), "GOT");
    assert.equal(resolveIataCode("Malmö"), "MMA");
    assert.equal(resolveIataCode("Paris"), "PAR");
  });

  it("matches a city name inside a longer phrase", () => {
    assert.equal(resolveIataCode("Arlanda"), "ARN");
    assert.equal(resolveIataCode("flight to Krabi Thailand"), "KBV");
  });

  it("returns null for unknown or empty places", () => {
    assert.equal(resolveIataCode(""), null);
    assert.equal(resolveIataCode("   "), null);
    assert.equal(resolveIataCode(undefined), null);
    assert.equal(resolveIataCode("Atlantis"), null);
  });
});
