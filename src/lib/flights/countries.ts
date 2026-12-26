/**
 * Country names and abbreviations that must not be treated as flight IATA codes.
 * ISO 3166-1 alpha-3 plus common travel aliases (UK, USA, UAE).
 */

export const COUNTRY_PLACE_HINT =
  "Please enter a city or airport rather than a country (e.g. New York / JFK or San Francisco / SFO).";

/** ISO 3166-1 alpha-3 codes. */
const COUNTRY_ALPHA3 = new Set([
  "ABW", "AFG", "AGO", "AIA", "ALA", "ALB", "AND", "ARE", "ARG", "ARM", "ASM", "ATA", "ATF", "ATG",
  "AUS", "AUT", "AZE", "BDI", "BEL", "BEN", "BES", "BFA", "BGD", "BGR", "BHR", "BHS", "BIH", "BLM",
  "BLR", "BLZ", "BMU", "BOL", "BRA", "BRB", "BRN", "BTN", "BVT", "BWA", "CAF", "CAN", "CCK", "CHE",
  "CHL", "CHN", "CIV", "CMR", "COD", "COG", "COK", "COL", "COM", "CPV", "CRI", "CUB", "CUW", "CXR",
  "CYM", "CYP", "CZE", "DEU", "DJI", "DMA", "DNK", "DOM", "DZA", "ECU", "EGY", "ERI", "ESH", "ESP",
  "EST", "ETH", "FIN", "FJI", "FLK", "FRA", "FRO", "FSM", "GAB", "GBR", "GEO", "GGY", "GHA", "GIB",
  "GIN", "GLP", "GMB", "GNB", "GNQ", "GRC", "GRD", "GRL", "GTM", "GUF", "GUM", "GUY", "HKG", "HMD",
  "HND", "HRV", "HTI", "HUN", "IDN", "IMN", "IND", "IOT", "IRL", "IRN", "IRQ", "ISL", "ISR", "ITA",
  "JAM", "JEY", "JOR", "JPN", "KAZ", "KEN", "KGZ", "KHM", "KIR", "KNA", "KOR", "KWT", "LAO", "LBN",
  "LBR", "LBY", "LCA", "LIE", "LKA", "LSO", "LTU", "LUX", "LVA", "MAC", "MAF", "MAR", "MCO", "MDA",
  "MDG", "MDV", "MEX", "MHL", "MKD", "MLI", "MLT", "MMR", "MNE", "MNG", "MNP", "MOZ", "MRT", "MSR",
  "MTQ", "MUS", "MWI", "MYS", "MYT", "NAM", "NCL", "NER", "NFK", "NGA", "NIC", "NIU", "NLD", "NOR",
  "NPL", "NRU", "NZL", "OMN", "PAK", "PAN", "PCN", "PER", "PHL", "PLW", "PNG", "POL", "PRI", "PRK",
  "PRT", "PRY", "PSE", "PYF", "QAT", "REU", "ROU", "RUS", "RWA", "SAU", "SDN", "SEN", "SGP", "SGS",
  "SHN", "SJM", "SLB", "SLE", "SLV", "SMR", "SOM", "SPM", "SRB", "SSD", "STP", "SUR", "SVK", "SVN",
  "SWE", "SWZ", "SXM", "SYC", "SYR", "TCA", "TCD", "TGO", "THA", "TJK", "TKL", "TKM", "TLS", "TON",
  "TTO", "TUN", "TUR", "TUV", "TWN", "TZA", "UGA", "UKR", "UMI", "URY", "USA", "UZB", "VAT", "VCT",
  "VEN", "VGB", "VIR", "VNM", "VUT", "WLF", "WSM", "YEM", "ZAF", "ZMB", "ZWE",
]);

/** Common aliases that are not official ISO codes. */
const COUNTRY_ALIASES = new Set([
  "uk",
  "u k",
  "gb",
  "usa",
  "u s a",
  "us",
  "u s",
  "uae",
  "u a e",
  "great britain",
  "britain",
  "england",
  "scotland",
  "wales",
  "northern ireland",
  "holland",
  "america",
  "united states of america",
  "czech republic",
  "czechia",
  "south korea",
  "north korea",
  "russia",
  "vietnam",
  "ivory coast",
  "east timor",
  "vatican",
  "palestine",
  "hong kong sar",
  "macau",
  "macao",
]);

const COUNTRY_NAMES = new Set([
  "afghanistan", "aland islands", "albania", "algeria", "american samoa", "andorra", "angola",
  "anguilla", "antarctica", "antigua and barbuda", "argentina", "armenia", "aruba", "australia",
  "austria", "azerbaijan", "bahamas", "bahrain", "bangladesh", "barbados", "belarus", "belgium",
  "belize", "benin", "bermuda", "bhutan", "bolivia", "bosnia and herzegovina", "botswana",
  "bouvet island", "brazil", "british indian ocean territory", "brunei", "bulgaria",
  "burkina faso", "burundi", "cabo verde", "cape verde", "cambodia", "cameroon", "canada",
  "cayman islands", "central african republic", "chad", "chile", "china", "christmas island",
  "cocos islands", "colombia", "comoros", "congo", "cook islands", "costa rica", "croatia",
  "cuba", "curacao", "cyprus", "denmark", "djibouti", "dominica", "dominican republic",
  "ecuador", "egypt", "el salvador", "equatorial guinea", "eritrea", "estonia", "eswatini",
  "swaziland", "ethiopia", "falkland islands", "faroe islands", "fiji", "finland", "france",
  "french guiana", "french polynesia", "gabon", "gambia", "georgia", "germany", "ghana",
  "gibraltar", "greece", "greenland", "grenada", "guadeloupe", "guam", "guatemala", "guernsey",
  "guinea", "guinea bissau", "guyana", "haiti", "honduras", "hungary", "iceland", "india",
  "indonesia", "iran", "iraq", "ireland", "isle of man", "israel", "italy", "jamaica", "japan",
  "jersey", "jordan", "kazakhstan", "kenya", "kiribati", "kuwait", "kyrgyzstan", "laos",
  "latvia", "lebanon", "lesotho", "liberia", "libya", "liechtenstein", "lithuania",
  "luxembourg", "madagascar", "malawi", "malaysia", "maldives", "mali", "malta",
  "marshall islands", "martinique", "mauritania", "mauritius", "mayotte", "mexico",
  "micronesia", "moldova", "monaco", "mongolia", "montenegro", "montserrat", "morocco",
  "mozambique", "myanmar", "burma", "namibia", "nauru", "nepal", "netherlands", "new caledonia",
  "new zealand", "nicaragua", "niger", "nigeria", "niue", "norfolk island",
  "north macedonia", "macedonia", "norway", "oman", "pakistan", "palau", "panama",
  "papua new guinea", "paraguay", "peru", "philippines", "pitcairn", "poland", "portugal",
  "puerto rico", "qatar", "reunion", "romania", "rwanda", "saint barthelemy", "saint helena",
  "saint kitts and nevis", "saint lucia", "saint martin", "saint pierre and miquelon",
  "saint vincent and the grenadines", "samoa", "san marino", "sao tome and principe",
  "saudi arabia", "senegal", "serbia", "seychelles", "sierra leone", "singapore",
  "sint maarten", "slovakia", "slovenia", "solomon islands", "somalia", "south africa",
  "south sudan", "spain", "sri lanka", "sudan", "suriname", "sweden", "switzerland", "syria",
  "taiwan", "tajikistan", "tanzania", "thailand", "togo", "tokelau", "tonga",
  "trinidad and tobago", "tunisia", "turkey", "turkiye", "turkmenistan",
  "turks and caicos islands", "tuvalu", "uganda", "ukraine", "united arab emirates",
  "united kingdom", "united states", "uruguay", "uzbekistan", "vanuatu", "venezuela",
  "yemen", "zambia", "zimbabwe",
]);

export function isCountryAlpha3(code: string): boolean {
  return COUNTRY_ALPHA3.has(code.toUpperCase());
}

/**
 * True when the whole query is a country name or abbreviation.
 * City names that are also countries (Singapore) are handled by the city map first.
 */
export function isCountryQuery(normalized: string): boolean {
  if (!normalized) return false;
  if (COUNTRY_NAMES.has(normalized) || COUNTRY_ALIASES.has(normalized)) return true;

  const compact = normalized.replace(/\s+/g, "");
  // Only well-known 2-letter aliases (UK/US/GB). Other alpha-2 codes such as LA
  // are left unresolved so they are not mistaken for countries like Laos.
  if (compact.length === 2 && COUNTRY_ALIASES.has(compact)) return true;
  if (compact.length === 3 && (isCountryAlpha3(compact) || COUNTRY_ALIASES.has(compact))) {
    return true;
  }
  return false;
}
