import { ArrowRight, Plane } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SecondaryLink } from "@/components/ui/SecondaryButton";
import {
  formatFlightClock,
  formatFlightDate,
  formatFlightDuration,
  formatStops,
} from "@/lib/flights/format";
import type { FlightLeg, FlightOffer } from "@/lib/flights/types";
import { formatStayTotal } from "@/lib/formatStayPrice";

type FlightOfferCardProps = {
  offer: FlightOffer;
  staysHref: string;
  destinationLabel: string;
};

function LegBlock({ label, leg }: { label: string; leg: FlightLeg }) {
  const flightLabel = leg.flightNumbers.length
    ? leg.flightNumbers.join(" · ")
    : leg.flightNumber;

  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">{label}</p>
      <div className="mt-2 flex items-start gap-3">
        {leg.airlineLogo ? (
          /* Airline marks come from the flights CDN, which is not in next/image hosts. */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={leg.airlineLogo}
            alt=""
            width={36}
            height={36}
            className="mt-0.5 h-9 w-9 rounded-control border border-border bg-surface object-contain p-1"
          />
        ) : (
          <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface-muted text-ink-muted">
            <Plane className="h-4 w-4" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">
            {leg.airlineName}
            {flightLabel ? <span className="font-medium text-ink-muted"> · {flightLabel}</span> : null}
          </p>
          <p className="mt-1 text-[0.9375rem] text-ink">
            <span className="font-semibold">{formatFlightClock(leg.departAt)}</span>
            <span className="mx-1.5 text-ink-muted">→</span>
            <span className="font-semibold">{formatFlightClock(leg.arriveAt)}</span>
            <span className="ml-2 text-ink-muted">
              {leg.originCode} → {leg.destinationCode}
            </span>
          </p>
          <p className="mt-1 text-[0.8125rem] text-ink-muted">
            {formatFlightDate(leg.departAt)}
            {" · "}
            {formatStops(leg.stops)}
            {" · "}
            {formatFlightDuration(leg.durationMinutes)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function FlightOfferCard({ offer, staysHref, destinationLabel }: FlightOfferCardProps) {
  const fareBits = [offer.cabin, offer.fareFamily].filter(Boolean).join(" · ");

  return (
    <Card as="article" className="p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 space-y-4">
          <LegBlock label={offer.inbound ? "Outbound" : "Flight"} leg={offer.outbound} />
          {offer.inbound ? <LegBlock label="Return" leg={offer.inbound} /> : null}
          {fareBits ? (
            <p className="text-[0.8125rem] text-ink-muted">{fareBits}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-3 lg:w-52 lg:items-end">
          <p className="font-display text-2xl font-semibold text-ink lg:text-right">
            {formatStayTotal(offer.price, offer.currency)}
          </p>
          <p className="text-xs text-ink-muted lg:text-right">Live total for this search</p>
          <SecondaryLink href={staysHref} className="w-full lg:w-auto">
            Safer stays in {destinationLabel}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </SecondaryLink>
        </div>
      </div>
    </Card>
  );
}
