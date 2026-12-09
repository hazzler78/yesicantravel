import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { destinations } from "../data/destinations";
import {
  DESTINATION_RELATED_GUIDES,
  SAFETY_QUERY_PHRASE,
  stayIntentLinkForBlog,
  titleAlreadyTargetsQuery,
} from "./relatedGuides";

const OWNED_BY_BLOG = [
  {
    city: "berlin",
    blogSlug: "is-berlin-safe-for-solo-female-travellers",
  },
  {
    city: "amsterdam",
    blogSlug: "amsterdam-safe-solo-women-night",
  },
  {
    city: "milan",
    blogSlug: "is-milan-safe-for-solo-female-travellers",
  },
  {
    city: "barcelona",
    blogSlug: "is-barcelona-safe-for-solo-female-travellers",
  },
  {
    city: "paris",
    blogSlug: "is-paris-safe-for-solo-female-travellers",
  },
  {
    city: "london",
    blogSlug: "is-london-safe-for-solo-female-travellers",
  },
] as const;

describe("safety query ownership", () => {
  for (const { city, blogSlug } of OWNED_BY_BLOG) {
    const query = SAFETY_QUERY_PHRASE[blogSlug];

    it(`${city} destination does not target “${query}” in title, H1 or FAQs`, () => {
      const dest = destinations.find((item) => item.slug === city);
      assert.ok(dest, `missing destination ${city}`);
      assert.ok(query);
      assert.equal(titleAlreadyTargetsQuery(dest.headline, query), false);
      assert.equal(titleAlreadyTargetsQuery(dest.metaTitle, query), false);
      assert.equal(titleAlreadyTargetsQuery(dest.metaDescription, query), false);
      for (const faq of dest.faqs ?? []) {
        assert.equal(
          titleAlreadyTargetsQuery(faq.question, query),
          false,
          faq.question,
        );
      }
    });

    it(`${city} links to the safety post and the post links back to hotels`, () => {
      const guide = DESTINATION_RELATED_GUIDES[city];
      assert.ok(guide);
      assert.equal(guide.href, `/blog/${blogSlug}`);
      assert.equal(titleAlreadyTargetsQuery(guide.label, query ?? ""), true);

      const dest = destinations.find((item) => item.slug === city);
      assert.ok(dest);
      const stay = stayIntentLinkForBlog(blogSlug, dest.city);
      assert.deepEqual(stay, {
        href: `/destinations/${city}`,
        label: `Safer hotels in ${dest.city}`,
        blurb: `Where to stay in ${dest.city} — neighbourhoods, reception hours, and dates pre-filled.`,
      });
    });
  }

  it("does not add a query line when the blog title already asks it", () => {
    assert.equal(
      titleAlreadyTargetsQuery(
        "Is Berlin safe for solo female travellers?",
        "Is Berlin safe for solo female travellers?",
      ),
      true,
    );
    assert.equal(
      titleAlreadyTargetsQuery(
        "Is Amsterdam safe at night for women?",
        "Is Amsterdam safe for solo female travellers?",
      ),
      false,
    );
  });
});
