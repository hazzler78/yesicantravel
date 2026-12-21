/**
 * Confirmed commercial markups for LiteAPI flights (Yes I Can Travel).
 *
 * Product decision (recorded 2026-11-03):
 * - Flight rates (fare / rate search): 10%
 * - Seats: 10%
 * - Bags: 10%
 *
 * LiteAPI accepts per-search `margin` overrides on POST /flights/rates when
 * flight margin editing is enabled on the account:
 *   { rateSearch, seats, bags, penalties? }  // percentages
 *
 * Pass these values into the LiteAPI flights request so customer-facing prices
 * include the markup. Do not invent fares client-side — apply margin via
 * LiteAPI, then display the returned total.
 *
 * If the account rejects per-request margin, the search retries once without
 * it and still displays only the totals LiteAPI returns.
 */

/** Percentage points passed to LiteAPI (10 = 10%). */
export const FLIGHT_MARKUP_RATE_SEARCH_PERCENT = 10;
export const FLIGHT_MARKUP_SEATS_PERCENT = 10;
export const FLIGHT_MARKUP_BAGS_PERCENT = 10;

/** Ready-to-send LiteAPI `margin` object for flight rate search. */
export const LITEAPI_FLIGHT_MARGIN = {
  rateSearch: FLIGHT_MARKUP_RATE_SEARCH_PERCENT,
  seats: FLIGHT_MARKUP_SEATS_PERCENT,
  bags: FLIGHT_MARKUP_BAGS_PERCENT,
} as const;

export type LiteApiFlightMargin = typeof LITEAPI_FLIGHT_MARGIN;
