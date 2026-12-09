/**
 * Event/destination → published SEO blog posts (internal linking + CTR).
 * Keep in sync with seeded ContentItem slugs.
 */

export const EVENT_RELATED_GUIDES: Record<
  string,
  { href: string; label: string; blurb: string }
> = {
  "rock-en-seine-paris-2026": {
    href: "/blog/rock-en-seine-paris-solo-women-hotels",
    label: "Rock en Seine solo stay guide",
    blurb: "Metro line 10, Boulogne, and late returns — written for women travelling alone.",
  },
  "lisbon-web-summit-2026": {
    href: "/blog/web-summit-lisbon-2026-solo-women-hotels",
    label: "Web Summit Lisbon solo hotels",
    blurb: "Red metro line, Parque das Nações, and a practical conference checklist.",
  },
  "berlin-marathon-2026": {
    href: "/blog/berlin-marathon-2026-solo-women-hotels",
    label: "Berlin Marathon 2026 solo stays",
    blurb: "Race-weekend neighbourhoods, early starts, and safety filters.",
  },
  "amsterdam-dance-event-2026": {
    href: "/blog/amsterdam-dance-event-2026-solo-women-hotels",
    label: "ADE solo hotels guide",
    blurb: "Centre bases, late returns, and what to filter before festival week.",
  },
  "amsterdam-dance-event-2027": {
    href: "/blog/amsterdam-dance-event-2026-solo-women-hotels",
    label: "ADE solo hotels guide",
    blurb: "Official ADE 2027 is 20–24 Oct — centre bases and night-bus plans for women alone.",
  },
  "vienna-christmas-markets-2026": {
    href: "/blog/is-vienna-safe-for-solo-female-travellers",
    label: "Is Vienna safe for solo female travellers?",
    blurb: "Innere Stadt bases, weekend U-Bahn nights, and what to filter before you book.",
  },
  "amsterdam-light-festival-2026": {
    href: "/blog/amsterdam-safe-solo-women-night",
    label: "Amsterdam safe at night for solo women",
    blurb: "Canal route walks, night buses after 00:30, and hotel filters that help.",
  },
  "prague-christmas-markets-2026": {
    href: "/blog/is-prague-safe-for-solo-female-travellers",
    label: "Is Prague safe for solo female travellers?",
    blurb: "Pickpockets, taxi scams, and neighbourhoods that work for market season.",
  },
};

export const DESTINATION_RELATED_GUIDES: Record<
  string,
  { href: string; label: string; blurb: string }
> = {
  milan: {
    href: "/blog/is-milan-safe-for-solo-female-travellers",
    label: "Is Milan safe for solo female travellers?",
    blurb: "Honest answer: neighbourhoods, metro nights, and what to filter before you book.",
  },
  amsterdam: {
    href: "/blog/amsterdam-safe-solo-women-night",
    label: "Is Amsterdam safe for solo female travellers?",
    blurb: "Day and night, Jordaan and De Pijp, night buses after 00:30, and hotel filters.",
  },
  london: {
    href: "/blog/is-london-safe-for-solo-female-travellers",
    label: "Is London safe for solo female travellers?",
    blurb: "Night Tube, licensed taxis vs minicabs, and neighbourhoods that work alone.",
  },
  paris: {
    href: "/blog/is-paris-safe-for-solo-female-travellers",
    label: "Is Paris safe for solo female travellers?",
    blurb: "Marais vs Saint-Germain, metro nights, and the scams you can walk past.",
  },
  berlin: {
    href: "/blog/is-berlin-safe-for-solo-female-travellers",
    label: "Is Berlin safe for solo female travellers?",
    blurb: "24h weekend U-Bahn, calm districts, and what to filter before you book.",
  },
  barcelona: {
    href: "/blog/is-barcelona-safe-for-solo-female-travellers",
    label: "Is Barcelona safe for solo female travellers?",
    blurb: "Theft vs violence, Eixample vs Raval, metro nights, and hotel filters that help.",
  },
  vienna: {
    href: "/blog/is-vienna-safe-for-solo-female-travellers",
    label: "Is Vienna safe for solo female travellers?",
    blurb: "Ringstraße districts, proof-of-payment U-Bahn, and calm bases after dark.",
  },
  okinawa: {
    href: "/blog/is-okinawa-safe-for-solo-female-travellers",
    label: "Is Okinawa safe for solo female travellers?",
    blurb: "Naha vs west-coast resorts, Yui Rail until 23:30, and what to filter before you book.",
  },
};

/**
 * Safety posts that own "is <city> safe for solo female travellers?".
 * Destination pages link here with that phrase as the anchor.
 * These posts link back to the destination with hotel/stay anchor text.
 * Their pages do not reuse the destination FAQ schema — that schema is stay intent.
 *
 * Amsterdam has no separate general safety post. `/blog/is-amsterdam-safe-for-solo-female-travellers`
 * already redirects to the night guide, which is the safety owner.
 */
export const SAFETY_QUERY_PHRASE: Record<string, string> = {
  "is-berlin-safe-for-solo-female-travellers": "Is Berlin safe for solo female travellers?",
  "amsterdam-safe-solo-women-night": "Is Amsterdam safe for solo female travellers?",
  "is-milan-safe-for-solo-female-travellers": "Is Milan safe for solo female travellers?",
  "is-barcelona-safe-for-solo-female-travellers": "Is Barcelona safe for solo female travellers?",
  "is-paris-safe-for-solo-female-travellers": "Is Paris safe for solo female travellers?",
  "is-london-safe-for-solo-female-travellers": "Is London safe for solo female travellers?",
};

/**
 * Blog slug → destination slug.
 * Posts that are not in SAFETY_QUERY_PHRASE reuse destination FAQs for FAQPage
 * rich results. Safety posts do not — those FAQs are stay intent.
 */
export const BLOG_TO_DESTINATION_SLUG: Record<string, string> = {
  "is-milan-safe-for-solo-female-travellers": "milan",
  "is-barcelona-safe-for-solo-female-travellers": "barcelona",
  "is-okinawa-safe-for-solo-female-travellers": "okinawa",
  "is-london-safe-for-solo-female-travellers": "london",
  "is-paris-safe-for-solo-female-travellers": "paris",
  "is-berlin-safe-for-solo-female-travellers": "berlin",
  "is-vienna-safe-for-solo-female-travellers": "vienna",
  "amsterdam-safe-solo-women-night": "amsterdam",
  "berlin-marathon-2026-solo-women-hotels": "berlin",
  "rock-en-seine-paris-solo-women-hotels": "paris",
  "amsterdam-dance-event-2026-solo-women-hotels": "amsterdam",
  "safe-solo-hotels-amsterdam-women": "amsterdam",
};

export function titleAlreadyTargetsQuery(title: string, query: string): boolean {
  const norm = (value: string) =>
    value
      .toLowerCase()
      .replace(/[“”"']/g, "")
      .replace(/\?/g, "")
      .replace(/\s+/g, " ")
      .trim();
  return norm(title).includes(norm(query));
}

/** Hotel/stay link from a safety post back to its destination page. */
export function stayIntentLinkForBlog(
  slug: string,
  city: string,
): { href: string; label: string; blurb: string } | null {
  if (!SAFETY_QUERY_PHRASE[slug]) return null;
  const destinationSlug = BLOG_TO_DESTINATION_SLUG[slug];
  if (!destinationSlug) return null;
  return {
    href: `/destinations/${destinationSlug}`,
    label: `Safer hotels in ${city}`,
    blurb: `Where to stay in ${city} — neighbourhoods, reception hours, and dates pre-filled.`,
  };
}

/** Blogs with prefilled search but no year-round destination page. */
export const BLOG_SEARCH_CTA: Record<string, { city: string; aiSearch: string }> = {
  "is-prague-safe-for-solo-female-travellers": {
    city: "Prague",
    aiSearch: "safe central hotels Prague Czech Republic well-lit near Old Town",
  },
};

/** Seasonal event pages tied to a safety blog (no DB body edits required). */
export const BLOG_RELATED_EVENTS: Record<
  string,
  { href: string; label: string; blurb: string }
> = {
  "is-prague-safe-for-solo-female-travellers": {
    href: "/events/prague-christmas-markets-2026",
    label: "Prague Christmas Markets 2026",
    blurb:
      "Old Town dates pre-filled — neighbourhoods, pickpocket plan, and a search wired to market week.",
  },
  "is-vienna-safe-for-solo-female-travellers": {
    href: "/events/vienna-christmas-markets-2026",
    label: "Vienna Christmas Markets 2026",
    blurb:
      "Innere Stadt bases and evening U-Bahn notes — open the event page for dated stay search.",
  },
};

/** Destinations featured on the safest-cities listicle (prefilled /results links). */
export const SAFEST_CITIES_DESTINATION_SLUGS = [
  "amsterdam",
  "berlin",
  "milan",
  "barcelona",
  "london",
  "paris",
] as const;
