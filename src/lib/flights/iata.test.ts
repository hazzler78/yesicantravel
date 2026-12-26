import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveFlightPlace, resolveIataCode } from "./iata";

describe("resolveIataCode", () => {
  it("uppercases a 3-letter airport or city code", () => {
    assert.equal(resolveIataCode("arn"), "ARN");
    assert.equal(resolveIataCode(" CDG "), "CDG");
    assert.equal(resolveIataCode("STO"), "STO");
    assert.equal(resolveIataCode("SFO"), "SFO");
    assert.equal(resolveIataCode("JFK"), "JFK");
    assert.equal(resolveIataCode("PAR"), "PAR");
    assert.equal(resolveIataCode("LON"), "LON");
    assert.equal(resolveIataCode("BCN"), "BCN");
    assert.equal(resolveIataCode("MIL"), "MIL");
    assert.equal(resolveIataCode("BER"), "BER");
    assert.equal(resolveIataCode("KBV"), "KBV");
    assert.equal(resolveIataCode("FRA"), "FRA");
    assert.equal(resolveIataCode("HKG"), "HKG");
  });

  it("maps city names, including Nordic spellings", () => {
    assert.equal(resolveIataCode("Stockholm"), "STO");
    assert.equal(resolveIataCode("Göteborg"), "GOT");
    assert.equal(resolveIataCode("Malmö"), "MMA");
    assert.equal(resolveIataCode("Paris"), "PAR");
    assert.equal(resolveIataCode("San Francisco"), "SFO");
    assert.equal(resolveIataCode("Singapore"), "SIN");
    assert.equal(resolveIataCode("Frankfurt"), "FRA");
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

describe("country queries", () => {
  it("does not treat country abbreviations as airport codes", () => {
    for (const query of ["USA", "UAE", "UK", "GBR", "SWE", "NOR", "DEU", "ESP", "ITA", "THA", "JPN", "CAN", "AUS"]) {
      assert.equal(resolveIataCode(query), null, query);
      assert.deepEqual(resolveFlightPlace(query), { status: "country" }, query);
    }
  });

  it("does not treat full country names as airport codes", () => {
    for (const query of ["United States", "United Kingdom", "Sweden", "Germany", "Thailand", "Japan", "Canada", "Australia"]) {
      assert.equal(resolveIataCode(query), null, query);
      assert.deepEqual(resolveFlightPlace(query), { status: "country" }, query);
    }
  });

  it("still resolves Singapore the city, which is also a country name", () => {
    assert.equal(resolveIataCode("Singapore"), "SIN");
    assert.deepEqual(resolveFlightPlace("SGP"), { status: "country" });
  });
});

describe("typo tolerance", () => {
  it("maps the common San Fransisco misspelling to SFO", () => {
    assert.equal(resolveIataCode("San Fransisco"), "SFO");
    assert.equal(resolveIataCode("san francsisco"), "SFO");
  });

  it("resolves other frequent city typos", () => {
    assert.equal(resolveIataCode("Barcalona"), "BCN");
    assert.equal(resolveIataCode("Amsterdan"), "AMS");
    assert.equal(resolveIataCode("Stockhom"), "STO");
    assert.equal(resolveIataCode("Copenhagan"), "CPH");
    assert.equal(resolveIataCode("Bankok"), "BKK");
    assert.equal(resolveIataCode("Los Angelos"), "LAX");
  });

  it("fuzzy-matches close typos on longer city names", () => {
    assert.equal(resolveIataCode("San Franciso"), "SFO");
    assert.equal(resolveIataCode("Barcelna"), "BCN");
    assert.equal(resolveIataCode("flight to San Fransisco"), "SFO");
  });

  it("does not fuzzy-match unrelated or short queries onto another city", () => {
    assert.equal(resolveIataCode("Atlantis"), null);
    assert.equal(resolveIataCode("Nome"), null);
    assert.equal(resolveIataCode("Sweden"), null);
    assert.deepEqual(resolveFlightPlace("Austria"), { status: "country" });
  });
});
