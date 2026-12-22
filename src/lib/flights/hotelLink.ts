import { popularCities } from "@/data/popularCities";
import { addDays } from "@/lib/stayDates";

const IATA_TO_CITY: Record<string, string> = {
  STO: "Stockholm",
  ARN: "Stockholm",
  BMA: "Stockholm",
  GOT: "Gothenburg",
  MMA: "Malmö",
  CPH: "Copenhagen",
  OSL: "Oslo",
  HEL: "Helsinki",
  PAR: "Paris",
  CDG: "Paris",
  ORY: "Paris",
  LON: "London",
  LHR: "London",
  LGW: "London",
  BER: "Berlin",
  MUC: "Munich",
  FRA: "Frankfurt",
  AMS: "Amsterdam",
  BCN: "Barcelona",
  MAD: "Madrid",
  ROM: "Rome",
  FCO: "Rome",
  MIL: "Milan",
  MXP: "Milan",
  LIN: "Milan",
  VCE: "Venice",
  VIE: "Vienna",
  LIS: "Lisbon",
  OPO: "Porto",
  PRG: "Prague",
  BUD: "Budapest",
  ATH: "Athens",
  DUB: "Dublin",
  BRU: "Brussels",
  ZRH: "Zurich",
  GVA: "Geneva",
  NCE: "Nice",
  LYS: "Lyon",
  MRS: "Marseille",
  MIA: "Miami",
};

function cityLabel(destinationQuery: string, destinationIata: string): string {
  const trimmed = destinationQuery.trim();
  if (trimmed && !/^[A-Za-z]{3}$/.test(trimmed)) return trimmed;
  return IATA_TO_CITY[destinationIata] ?? destinationIata;
}

function stayCheckout(departDate: string, returnDate?: string): string {
  if (returnDate && returnDate > departDate) return returnDate;
  return addDays(departDate, 2);
}

/**
 * Hotel search for the flight destination. Uses a known placeId when we have one
 * so the stays page can quote a real city; otherwise falls back to a city query.
 */
export function saferStaysHref(opts: {
  destinationQuery: string;
  destinationIata: string;
  departDate: string;
  returnDate?: string;
  adults: number;
}): string {
  const city = cityLabel(opts.destinationQuery, opts.destinationIata);
  const popular = popularCities.find((entry) => entry.city.toLowerCase() === city.toLowerCase());
  const checkout = stayCheckout(opts.departDate, opts.returnDate);

  const query = new URLSearchParams({
    checkin: opts.departDate,
    checkout,
    adults: String(opts.adults),
  });
  if (popular?.placeId) query.set("placeId", popular.placeId);
  else query.set("aiSearch", `hotels in ${city}`);
  return `/results?${query.toString()}`;
}

export function destinationCityLabel(destinationQuery: string, destinationIata: string): string {
  return cityLabel(destinationQuery, destinationIata);
}
