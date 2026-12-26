/**
 * Resolve free-text cities/airports to IATA city or airport codes for LiteAPI flights.
 * Generic — not limited to a fixed launch route. Prefer city codes when LiteAPI expects them
 * (e.g. STO, PAR); airport codes (ARN, KBV) also work for many markets.
 */

import { isCountryQuery } from "./countries";

const CITY_TO_IATA: Record<string, string> = {
  // Nordics
  stockholm: "STO",
  arlanda: "ARN",
  bromma: "BMA",
  gothenburg: "GOT",
  goteborg: "GOT",
  göteborg: "GOT",
  malmo: "MMA",
  malmö: "MMA",
  copenhagen: "CPH",
  kopenhamn: "CPH",
  köpenhamn: "CPH",
  oslo: "OSL",
  helsinki: "HEL",
  // Europe hubs
  paris: "PAR",
  orly: "ORY",
  "charles de gaulle": "CDG",
  london: "LON",
  heathrow: "LHR",
  gatwick: "LGW",
  berlin: "BER",
  munich: "MUC",
  munchen: "MUC",
  münchen: "MUC",
  frankfurt: "FRA",
  amsterdam: "AMS",
  barcelona: "BCN",
  madrid: "MAD",
  rome: "ROM",
  rom: "ROM",
  milan: "MIL",
  milano: "MIL",
  venice: "VCE",
  venezia: "VCE",
  vienna: "VIE",
  wien: "VIE",
  lisbon: "LIS",
  lisboa: "LIS",
  porto: "OPO",
  prague: "PRG",
  praga: "PRG",
  budapest: "BUD",
  athens: "ATH",
  dublin: "DUB",
  brussels: "BRU",
  zurich: "ZRH",
  geneva: "GVA",
  nice: "NCE",
  lyon: "LYS",
  marseille: "MRS",
  edinburgh: "EDI",
  reykjavik: "KEF",
  // Asia / long-haul common
  krabi: "KBV",
  bangkok: "BKK",
  phuket: "HKT",
  "koh samui": "USM",
  samui: "USM",
  singapore: "SIN",
  "hong kong": "HKG",
  tokyo: "TYO",
  osaka: "OSA",
  seoul: "SEL",
  bali: "DPS",
  denpasar: "DPS",
  dubai: "DXB",
  "abu dhabi": "AUH",
  delhi: "DEL",
  mumbai: "BOM",
  // Americas
  "new york": "NYC",
  nyc: "NYC",
  "los angeles": "LAX",
  "san francisco": "SFO",
  miami: "MIA",
  chicago: "CHI",
  toronto: "YTO",
  vancouver: "YVR",
  // Africa / other
  cairo: "CAI",
  "cape town": "CPT",
  johannesburg: "JNB",
  istanbul: "IST",
};

/** Frequent travel-city misspellings that should resolve without fuzzy search. */
const CITY_MISSPELLINGS: Record<string, string> = {
  "san fransisco": "SFO",
  "san francsisco": "SFO",
  "san francico": "SFO",
  "san fran cisco": "SFO",
  "los angelos": "LAX",
  "los angles": "LAX",
  "los angelas": "LAX",
  barcalona: "BCN",
  barcellona: "BCN",
  amsterdan: "AMS",
  amstardam: "AMS",
  stockhom: "STO",
  stockhlom: "STO",
  copenhagan: "CPH",
  copenhaven: "CPH",
  gothenberg: "GOT",
  frankfort: "FRA",
  frankfuhrt: "FRA",
  singapour: "SIN",
  bangcock: "BKK",
  bankok: "BKK",
  bangkokg: "BKK",
  phucket: "HKT",
  istanbull: "IST",
  istambul: "IST",
  tokio: "TYO",
  newyork: "NYC",
  "new yourk": "NYC",
  maimi: "MIA",
  chicargo: "CHI",
  vancover: "YVR",
  johanesburg: "JNB",
  johannesberg: "JNB",
  "cape towne": "CPT",
  marseilles: "MRS",
  edimburgh: "EDI",
  reykjavic: "KEF",
};

/**
 * ISO alpha-3 codes that are also airport/city IATA codes this product uses.
 * FRA is Frankfurt (and Germany); HKG is Hong Kong. Other collisions such as
 * USA, CAN, and AUS stay country queries so LiteAPI is not sent a country.
 */
const PRESERVED_IATA_COUNTRY_COLLISIONS = new Set(["FRA", "HKG"]);

const MIN_FUZZY_CITY_LENGTH = 6;
const FUZZY_DISTANCE_SHORT = 1;
const FUZZY_DISTANCE_LONG = 2;
const FUZZY_LONG_QUERY_LENGTH = 10;

export type FlightPlaceResolution =
  | { status: "resolved"; code: string }
  | { status: "country" }
  | { status: "unresolved" };

/** Already looks like an IATA code (3 letters). */
function looksLikeIata(value: string): boolean {
  return /^[A-Za-z]{3}$/.test(value.trim());
}

export function normalizePlaceName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function boundedLevenshtein(a: string, b: string, maxDistance: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDistance) return maxDistance + 1;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > maxDistance) return maxDistance + 1;
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

function maxFuzzyDistance(length: number): number {
  return length >= FUZZY_LONG_QUERY_LENGTH ? FUZZY_DISTANCE_LONG : FUZZY_DISTANCE_SHORT;
}

function lookupExactCity(key: string): string | null {
  return CITY_TO_IATA[key] ?? CITY_MISSPELLINGS[key] ?? null;
}

function lookupCitySubstring(key: string): string | null {
  const entries = [...Object.entries(CITY_TO_IATA), ...Object.entries(CITY_MISSPELLINGS)].sort(
    (a, b) => b[0].length - a[0].length,
  );
  for (const [needle, code] of entries) {
    if (needle.length >= 4 && key.includes(needle)) return code;
  }
  return null;
}

function fuzzyMatchCity(candidate: string): string | null {
  if (candidate.length < MIN_FUZZY_CITY_LENGTH) return null;
  if (isCountryQuery(candidate)) return null;

  const maxDistance = maxFuzzyDistance(candidate.length);
  let bestCode: string | null = null;
  let bestDistance = maxDistance + 1;
  let tied = false;

  const cities = Object.entries(CITY_TO_IATA).filter(
    ([name]) => name.length >= MIN_FUZZY_CITY_LENGTH,
  );

  for (const [name, code] of cities) {
    const distance = boundedLevenshtein(candidate, name, maxDistance);
    if (distance === 0 || distance > maxDistance) continue;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestCode = code;
      tied = false;
    } else if (distance === bestDistance && code !== bestCode) {
      tied = true;
    }
  }

  if (!bestCode || tied) return null;
  return bestCode;
}

function fuzzyMatchCityWindows(key: string): string | null {
  const whole = fuzzyMatchCity(key);
  if (whole) return whole;

  const words = key.split(" ").filter(Boolean);
  if (words.length < 2) return null;

  const cityWordCounts = new Set(
    Object.keys(CITY_TO_IATA)
      .filter((name) => name.length >= MIN_FUZZY_CITY_LENGTH)
      .map((name) => name.split(" ").length),
  );

  for (const windowSize of cityWordCounts) {
    if (windowSize < 1 || windowSize > words.length) continue;
    for (let i = 0; i <= words.length - windowSize; i += 1) {
      const window = words.slice(i, i + windowSize).join(" ");
      const match = fuzzyMatchCity(window);
      if (match) return match;
    }
  }
  return null;
}

function isPreservedIataCollision(raw: string): boolean {
  return looksLikeIata(raw) && PRESERVED_IATA_COUNTRY_COLLISIONS.has(raw.trim().toUpperCase());
}

/**
 * Resolve a user place string, distinguishing countries from unknown cities.
 * Countries must not be sent to LiteAPI as IATA codes (USA is Concord, NC).
 */
export function resolveFlightPlace(place: string | undefined | null): FlightPlaceResolution {
  if (!place) return { status: "unresolved" };
  const raw = place.trim();
  if (!raw) return { status: "unresolved" };

  const key = normalizePlaceName(raw);

  const exactCity = lookupExactCity(key);
  if (exactCity) return { status: "resolved", code: exactCity };

  if (isPreservedIataCollision(raw)) {
    return { status: "resolved", code: raw.toUpperCase() };
  }

  if (isCountryQuery(key)) {
    return { status: "country" };
  }

  if (looksLikeIata(raw)) {
    return { status: "resolved", code: raw.toUpperCase() };
  }

  const substring = lookupCitySubstring(key);
  if (substring) return { status: "resolved", code: substring };

  const fuzzy = fuzzyMatchCityWindows(key);
  if (fuzzy) return { status: "resolved", code: fuzzy };

  return { status: "unresolved" };
}

/**
 * Map a user/city string to an IATA code. Returns null if unknown or a country —
 * caller should ask for clarification rather than inventing a code.
 */
export function resolveIataCode(place: string | undefined | null): string | null {
  const resolved = resolveFlightPlace(place);
  return resolved.status === "resolved" ? resolved.code : null;
}
