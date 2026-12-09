import type { Metadata } from "next";
import Link from "next/link";
import { Check, Dot, LifeBuoy } from "lucide-react";
import { notFound } from "next/navigation";
import {
  getDestinationBySlug,
  getAllDestinationSlugs,
  getRelatedDestinations,
} from "@/data/destinations";
import { getUpcomingEventsInCity } from "@/data/events";
import { getPlaceIdForDestinationSlug } from "@/data/popularCities";
import { formatStayWindow, getDefaultStayWindow } from "@/lib/stayDates";
import { buildResultsPath } from "@/lib/resultsSearchUrl";
import Image from "next/image";
import { FromPriceBadge } from "@/components/FromPriceBadge";
import { CityCardPhoto } from "@/components/cities/CityCardPhoto";
import { EmailSignupBox } from "@/components/EmailSignupBox";
import { getCityPhotoBySlug } from "@/lib/cityPhotos";
import { DESTINATION_RELATED_GUIDES } from "@/lib/relatedGuides";
import { ContentSearchCta } from "@/components/content/ContentSearchCta";

const BASE_URL = "https://yesicantravel.com";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const dest = getDestinationBySlug(slug);
  if (!dest) return { title: "Destination not found" };

  // Absolute title: layout template ("%s | Yes I Can Travel") truncates the exact
  // GSC query in SERPs ("is milan safe for solo female travellers").
  return {
    title: { absolute: dest.metaTitle },
    description: dest.metaDescription,
    openGraph: {
      title: dest.metaTitle,
      description: dest.metaDescription,
      url: `${BASE_URL}/destinations/${slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: dest.metaTitle,
      description: dest.metaDescription,
    },
    alternates: { canonical: `${BASE_URL}/destinations/${slug}` },
  };
}

export function generateStaticParams() {
  return getAllDestinationSlugs().map((slug) => ({ slug }));
}

// Pre-filled dates roll forward with the calendar, so this can't be built once.
export const revalidate = 3600;

export default async function DestinationPage({ params }: Props) {
  const { slug } = await params;
  const dest = getDestinationBySlug(slug);
  if (!dest) notFound();

  // The hard-coded checkin/checkout on each destination were March 2026 dates,
  // so every CTA here pointed at a stay in the past.
  const stay = getDefaultStayWindow();
  // Same placeId (when we have one) as the from-price quote, so the figure
  // on this page is actually on the results list the CTA opens.
  const placeId = getPlaceIdForDestinationSlug(slug);
  const searchUrl = buildResultsPath({
    placeId,
    aiSearch: placeId ? undefined : dest.aiSearch,
    stay,
  });

  const canonicalUrl = `${BASE_URL}/destinations/${slug}`;
  const related = getRelatedDestinations(slug, 3);
  const cityEvents = getUpcomingEventsInCity(dest.city, 4);
  const photo = getCityPhotoBySlug(slug);
  const safetyGuide = DESTINATION_RELATED_GUIDES[dest.slug];

  // JSON-LD: BreadcrumbList + TouristDestination. Helps Google understand
  // topical relevance of thin templated pages while we build out richer copy.
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Destinations",
        item: `${BASE_URL}/popular-cities`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: dest.city,
        item: canonicalUrl,
      },
    ],
  };

  const destinationJsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: dest.eventShortName
      ? `${dest.city} – ${dest.eventShortName}`
      : dest.headline,
    description: dest.metaDescription,
    url: canonicalUrl,
    touristType: "Solo female travellers",
    address: {
      "@type": "PostalAddress",
      addressLocality: dest.city,
      addressCountry: dest.country,
    },
  };

  // FAQPage JSON-LD is only valid when there's at least one FAQ.
  const faqJsonLd =
    dest.faqs && dest.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: dest.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }
      : null;

  return (
    <div className="bg-canvas">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(destinationJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 md:py-12">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink-muted">
          <Link href="/" className="hover:underline">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/destinations" className="hover:underline">Destinations</Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{dest.city}</span>
        </nav>
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal">
            {dest.city}, {dest.country}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">
            {dest.headline}
          </h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted md:text-base">
            {dest.subheadline}
          </p>
        </header>

        {safetyGuide && (
          <aside className="mb-8 rounded-card border border-teal/25 bg-teal-soft/20 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-teal">
              Safety guide
            </p>
            <Link
              href={safetyGuide.href}
              className="mt-1 block font-display text-lg font-semibold text-ink hover:text-teal"
            >
              {safetyGuide.label}
            </Link>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">{safetyGuide.blurb}</p>
          </aside>
        )}

        {photo && (
          <div className="mb-8 overflow-hidden rounded-card border border-border">
            <CityCardPhoto src={photo.src} alt={photo.alt} priority className="rounded-card" />
          </div>
        )}

        <ContentSearchCta
          className="mb-8 mt-6"
          city={dest.city}
          placeId={placeId}
          aiSearch={placeId ? undefined : dest.aiSearch}
          trackingSource={`destination_${dest.slug}`}
        />

        <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">
            {dest.whyDemand ? "Why now?" : "Planning your stay"}
          </h2>
          <p className="rounded-control bg-teal-soft px-4 py-2.5 text-[0.9375rem] font-semibold text-ink">
            Dates pre-filled: {formatStayWindow(stay)}
          </p>
          <FromPriceBadge
            endpoint={`/api/destinations/${encodeURIComponent(slug)}/min-price`}
            detail="for these dates · one traveller"
          />
          {dest.whyDemand ? (
            <p className="mb-4 mt-4 text-ink-muted">{dest.whyDemand}</p>
          ) : (
            <p className="mb-4 mt-4 text-ink-muted">
              We&apos;ve set a two-night stay a couple of weeks out so you can see real prices
              straight away. Change the dates, the length and the number of travellers on the
              results page — nothing here is locked in.
            </p>
          )}
          {dest.events && <p className="text-sm font-medium text-teal">{dest.events}</p>}
        </section>

        <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">How we help</h2>
          <ul className="space-y-2 text-ink-muted">
            <li className="flex items-start gap-2">
              <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
              Filter for rating, budget and free cancellation; see safety signals on each stay
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
              Neighbourhood safety tips and area guidance
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
              Free cancellation options so you stay flexible
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
              Stays reviewed and rated by women travellers
            </li>
          </ul>
        </section>

        {dest.knownFor && dest.knownFor.length > 0 && (
          <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">
              What {dest.city} is known for
            </h2>
            <ul className="space-y-2 text-ink-muted">
              {dest.knownFor.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Dot className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        )}

        {dest.neighbourhoods && dest.neighbourhoods.length > 0 && (
          <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-4 font-display text-lg font-semibold text-ink">
              Where to stay – neighbourhood guide
            </h2>
            <div className="space-y-5">
              {dest.neighbourhoods.map((n) => (
                <div key={n.name}>
                  <div className="mb-1 flex items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-ink">
                      {n.name}
                    </h3>
                    <span
                      className={
                        n.verdict === "recommended"
                          ? "rounded-full bg-positive-soft px-2 py-0.5 text-xs font-medium text-positive"
                          : "rounded-full bg-coral-soft px-2 py-0.5 text-xs font-medium text-coral"
                      }
                    >
                      {n.verdict === "recommended" ? "Recommended" : "Extra awareness"}
                    </span>
                  </div>
                  <p className="text-sm text-ink-muted">{n.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {dest.safetyTips && dest.safetyTips.length > 0 && (
          <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">
              Solo female safety tips for {dest.city}
            </h2>
            {safetyGuide && (
              <p className="mb-3 text-sm text-ink-muted">
                Short version for choosing a hotel.{" "}
                <Link
                  href={safetyGuide.href}
                  className="font-semibold text-teal underline underline-offset-4"
                >
                  {safetyGuide.label}
                </Link>{" "}
                is the full guide — night transport, neighbourhoods and what to filter before you book.
              </p>
            )}
            <ul className="space-y-2 text-ink-muted">
              {dest.safetyTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        )}

        {dest.gettingAround && (
          <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">
              Getting around safely
            </h2>
            <p className="text-sm text-ink-muted">{dest.gettingAround}</p>
          </section>
        )}

        {dest.supportLine && (
          <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">
              If you need help in {dest.city}
            </h2>
            <p className="mb-4 text-sm text-ink-muted">
              Worth saving before you travel, not after. In an emergency anywhere in Europe,
              call <strong className="font-semibold text-ink">112</strong>.
            </p>
            <div className="flex items-start gap-3 rounded-control bg-teal-soft px-4 py-3">
              <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
              <div>
                <p className="font-semibold text-ink">
                  {dest.supportLine.name} ·{" "}
                  <span className="tabular-nums">{dest.supportLine.number}</span>
                </p>
                <p className="mt-1 text-sm text-ink-muted">{dest.supportLine.description}</p>
              </div>
            </div>
          </section>
        )}

        {dest.faqs && dest.faqs.length > 0 && (
          <section className="mb-10 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-4 font-display text-lg font-semibold text-ink">
              Frequently asked questions
            </h2>
            <dl className="space-y-5">
              {dest.faqs.map((f) => (
                <div key={f.question}>
                  <dt className="mb-1 font-semibold text-ink">{f.question}</dt>
                  <dd className="text-sm text-ink-muted">{f.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="rounded-card bg-surface-inverse p-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-teal-soft/70">
            Dates pre-filled · {formatStayWindow(stay)}
          </p>
          <p className="mb-4 font-display text-lg font-semibold text-ink-inverse">
            Ready to find your stay in {dest.city}?
          </p>
          <p className="mb-5 text-[0.9375rem] text-ink-inverse/70">
            You can change dates, travellers and filters on the results page.
          </p>
          <Link
            href={searchUrl}
            className="inline-flex min-h-[52px] items-center justify-center rounded-control bg-coral px-6 text-base font-semibold text-white transition-colors hover:bg-coral-hover"
          >
            Find safer stays in {dest.city}
          </Link>
        </div>

        {cityEvents.length > 0 && (
          <section className="mt-12 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-1 font-display text-lg font-semibold text-ink">
              What&apos;s on in {dest.city}
            </h2>
            <p className="mb-4 text-sm text-ink-muted">
              Prices and availability change sharply around these dates. Each guide covers
              getting home late on the nights the event is running.
            </p>
            <ul className="space-y-3">
              {cityEvents.map((event) => (
                <li key={event.slug}>
                  <Link
                    href={`/events/${event.slug}`}
                    className="block rounded-card border border-border bg-surface p-4 transition-colors hover:border-border-strong"
                  >
                    <p className="font-semibold text-ink">{event.eventName}</p>
                    <p className="mt-1 text-sm text-ink-muted">{event.dateRange}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-12 rounded-card border border-border bg-surface p-5 shadow-card">
            <h2 className="mb-4 font-display text-lg font-semibold text-ink">
              Other safer stays for solo women
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {related.map((r) => {
                const relatedPhoto = getCityPhotoBySlug(r.slug);
                return (
                  <li key={r.slug}>
                    <Link
                      href={`/destinations/${r.slug}`}
                      className="block overflow-hidden rounded-card border border-border bg-surface transition-colors hover:border-border-strong"
                    >
                      {relatedPhoto && (
                        <span className="relative block aspect-[16/10] bg-surface-muted">
                          <Image
                            src={relatedPhoto.src}
                            alt=""
                            fill
                            sizes="(max-width: 640px) 100vw, 33vw"
                            className="object-cover"
                          />
                        </span>
                      )}
                      <span className="block p-4">
                        <p className="text-xs font-medium uppercase tracking-wider text-teal">
                          {r.country}
                        </p>
                        <p className="mt-1 font-semibold text-ink">{r.city}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{r.subheadline}</p>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="mt-10 rounded-card border border-border bg-surface p-5 shadow-card">
          <EmailSignupBox
            variant="compact"
            city={dest.city}
            placement="destinations"
            pagePath={`/destinations/${dest.slug}`}
          />
        </div>

      </div>
    </div>
  );
}
