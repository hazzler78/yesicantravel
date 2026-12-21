/**
 * Resolve free-text cities/airports to IATA city or airport codes for LiteAPI flights.
 * Generic — not limited to a fixed launch route. Prefer city codes when LiteAPI expects them
 * (e.g. STO, PAR); airport codes (ARN, KBV) also work for many markets.
 */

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

/** Already looks like an IATA code (3 letters). */
function looksLikeIata(value: string): boolean {
  return /^[A-Za-z]{3}$/.test(value.trim());
}

/**
 * Map a user/city string to an IATA code. Returns null if unknown —
 * caller should ask for clarification rather than inventing a code.
 */
export function resolveIataCode(place: string | undefined | null): string | null {
  if (!place) return null;
  const raw = place.trim();
  if (!raw) return null;
  if (looksLikeIata(raw)) return raw.toUpperCase();

  const key = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (CITY_TO_IATA[key]) return CITY_TO_IATA[key];

  // Substring match for "Stockholm Arlanda", "flight to Krabi Thailand", etc.
  const entries = Object.entries(CITY_TO_IATA).sort((a, b) => b[0].length - a[0].length);
  for (const [needle, code] of entries) {
    if (key.includes(needle)) return code;
  }

  return null;
}
