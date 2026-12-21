"use client";

import { FormEvent, useMemo, useState } from "react";
import { ArrowLeftRight, LoaderCircle, Search } from "lucide-react";
import { useCurrency } from "@/components/currency/CurrencyControl";
import { FlightOfferCard } from "@/components/flights/FlightOfferCard";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryLink } from "@/components/ui/SecondaryButton";
import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { CURRENCY_OPTIONS, isCurrencyCode, type CurrencyCode } from "@/lib/currency";
import { destinationCityLabel, saferStaysHref } from "@/lib/flights/hotelLink";
import type { FlightSearchResponse } from "@/lib/flights/types";
import { localIsoDaysFromNow } from "@/lib/localIsoDate";

type TripType = "one-way" | "round-trip";

export function FlightsExplorer() {
  const siteCurrency = useCurrency();
  const defaultDepart = useMemo(() => localIsoDaysFromNow(14), []);
  const defaultReturn = useMemo(() => localIsoDaysFromNow(21), []);

  const [origin, setOrigin] = useState("Stockholm");
  const [destination, setDestination] = useState("Paris");
  const [departDate, setDepartDate] = useState(defaultDepart);
  const [returnDate, setReturnDate] = useState(defaultReturn);
  const [tripType, setTripType] = useState<TripType>("round-trip");
  const [adults, setAdults] = useState(1);
  const [currencyOverride, setCurrencyOverride] = useState<CurrencyCode | null>(null);
  const currency = currencyOverride ?? siteCurrency;
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FlightSearchResponse | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const swapAirports = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!origin.trim() || !destination.trim() || !departDate) {
      setFormError("Enter origin, destination, and a departure date.");
      return;
    }
    if (tripType === "round-trip" && !returnDate) {
      setFormError("Choose a return date, or switch to one-way.");
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const response = await fetch("/api/flights/search", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          origin: origin.trim(),
          destination: destination.trim(),
          departDate,
          returnDate: tripType === "round-trip" ? returnDate : undefined,
          adults,
          currency,
        }),
      });
      const payload = (await response.json()) as FlightSearchResponse;
      setResult(payload);
    } catch {
      setResult({
        ok: false,
        error: "search_failed",
        message: "Flight search hit a snag. Please try again.",
        offers: [],
      });
    } finally {
      setLoading(false);
    }
  }

  const staysHref =
    result && (result.ok || result.destination?.iata)
      ? saferStaysHref({
          destinationQuery: result.destination?.query ?? destination,
          destinationIata: result.destination?.iata ?? destination,
          departDate: result.departDate ?? departDate,
          returnDate: result.returnDate ?? (tripType === "round-trip" ? returnDate : undefined),
          adults: result.adults ?? adults,
        })
      : saferStaysHref({
          destinationQuery: destination,
          destinationIata: destination,
          departDate,
          returnDate: tripType === "round-trip" ? returnDate : undefined,
          adults,
        });

  const destinationLabel = destinationCityLabel(
    result?.destination?.query ?? destination,
    result?.destination?.iata ?? destination,
  );

  return (
    <div className="space-y-8">
      <Card className="p-5 sm:p-6">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Trip type</legend>
            {(
              [
                ["round-trip", "Round trip"],
                ["one-way", "One way"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTripType(value)}
                aria-pressed={tripType === value}
                className={`min-h-[44px] rounded-control px-4 text-[0.9375rem] font-semibold transition-colors ${
                  tripType === value
                    ? "bg-teal text-white"
                    : "border border-border bg-surface text-ink hover:bg-surface-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </fieldset>

          <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr]">
            <TextField
              id="flight-origin"
              label="From"
              value={origin}
              onChange={(event) => setOrigin(event.target.value)}
              placeholder="City or airport code"
              autoComplete="off"
              hint="City name or 3-letter code, e.g. Stockholm or ARN"
            />
            <div className="flex items-end justify-center md:pb-7">
              <button
                type="button"
                onClick={swapAirports}
                className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted"
                aria-label="Swap origin and destination"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <TextField
              id="flight-destination"
              label="To"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="City or airport code"
              autoComplete="off"
              hint="City name or 3-letter code, e.g. Paris or CDG"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TextField
              id="flight-depart"
              label="Departure"
              type="date"
              value={departDate}
              onChange={(event) => setDepartDate(event.target.value)}
              required
            />
            {tripType === "round-trip" ? (
              <TextField
                id="flight-return"
                label="Return"
                type="date"
                value={returnDate}
                min={departDate}
                onChange={(event) => setReturnDate(event.target.value)}
              />
            ) : (
              <div className="hidden lg:block" aria-hidden />
            )}
            <SelectField
              id="flight-adults"
              label="Travellers"
              value={String(adults)}
              onChange={(event) => setAdults(Number(event.target.value))}
            >
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "adult" : "adults"}
                </option>
              ))}
            </SelectField>
            <SelectField
              id="flight-currency"
              label="Currency"
              value={currency}
              onChange={(event) => {
                const next = event.target.value;
                if (isCurrencyCode(next)) setCurrencyOverride(next);
              }}
            >
              {CURRENCY_OPTIONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          </div>

          {formError ? (
            <p className="text-[0.8125rem] font-medium text-coral" role="alert">
              {formError}
            </p>
          ) : null}

          <PrimaryButton type="submit" disabled={loading} fullWidth={false} className="min-w-[180px]">
            {loading ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                Searching live fares…
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden />
                Search flights
              </>
            )}
          </PrimaryButton>
        </form>
      </Card>

      <div aria-live="polite">
        {loading ? (
          <Card tone="muted" className="p-6">
            <p className="font-semibold text-ink">Looking up live fares…</p>
            <p className="mt-2 text-[0.9375rem] text-ink-muted">
              This can take a few seconds while airlines return current prices.
            </p>
          </Card>
        ) : null}

        {!loading && result && !result.ok ? (
          <Card className="border-coral/30 bg-coral-soft p-6">
            <p className="font-semibold text-ink">
              {result.error === "no_flights" ? "No live fares for this search" : "We couldn’t complete that search"}
            </p>
            <p className="mt-2 text-[0.9375rem] text-ink-muted">{result.message}</p>
          </Card>
        ) : null}

        {!loading && result?.ok ? (
          <section className="space-y-4" aria-labelledby="flight-results-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="flight-results-heading" className="font-display text-2xl font-semibold text-ink">
                  {result.offerCount} live {result.offerCount === 1 ? "fare" : "fares"}
                </h2>
                <p className="mt-1 text-[0.9375rem] text-ink-muted">
                  {result.origin.iata} → {result.destination.iata}
                  {result.returnDate ? ` · return ${result.returnDate}` : " · one way"}
                  {" · "}
                  {result.adults} {result.adults === 1 ? "adult" : "adults"}
                </p>
              </div>
              <SecondaryLink href={staysHref}>Explore safer stays in {destinationLabel}</SecondaryLink>
            </div>
            <p className="text-[0.9375rem] text-ink-muted">
              These are live totals from our flight partner for fare discovery. Flight booking on Yes
              I Can Travel is coming soon — you can already compare safer solo-friendly stays in{" "}
              {destinationLabel}.
            </p>
            {result.marginFallback ? (
              <p className="text-[0.8125rem] text-ink-muted">
                Prices below are the totals returned by the flight partner for this search.
              </p>
            ) : null}
            <ul className="space-y-4">
              {result.offers.map((offer) => (
                <li key={`${offer.offerId}-${offer.outbound.departAt}`}>
                  <FlightOfferCard
                    offer={offer}
                    staysHref={staysHref}
                    destinationLabel={destinationLabel}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {!loading && !result ? (
          <Card tone="muted" className="p-6">
            <p className="font-semibold text-ink">Search live fares when you’re ready</p>
            <p className="mt-2 text-[0.9375rem] text-ink-muted">
              Enter a route and dates to see current airline prices. We show the totals we receive —
              never estimated or invented fares.
            </p>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
