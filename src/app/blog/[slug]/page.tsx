import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { ContentStatus } from "@prisma/client";
import LeadMagnetForm from "@/components/LeadMagnetForm";
import { EmailSignupBox } from "@/components/EmailSignupBox";
import { AskChatGptCta } from "@/components/AskChatGptCta";
import { ShareButton } from "@/components/ShareButton";
import { Card } from "@/components/ui/Card";
import { PrimaryLink } from "@/components/ui/PrimaryButton";
import { SecondaryLink } from "@/components/ui/SecondaryButton";
import { prisma } from "@/lib/prisma";
import {
  BLOG_RELATED_EVENTS,
  BLOG_SEARCH_CTA,
  BLOG_TO_DESTINATION_SLUG,
  SAFETY_QUERY_PHRASE,
  stayIntentLinkForBlog,
  titleAlreadyTargetsQuery,
} from "@/lib/relatedGuides";
import { enrichResultsHref } from "@/lib/resultsSearchUrl";
import { SafestCitiesSearchCta } from "@/components/content/SafestCitiesSearchCta";
import { getDestinationBySlug } from "@/data/destinations";
import { ogImageForPath } from "@/lib/readyPins";
import { ContentSearchCta } from "@/components/content/ContentSearchCta";
import { getPlaceIdForDestinationSlug } from "@/data/popularCities";
import { preferredEmailCaptureKind } from "@/lib/emailCapture";
import { absoluteSeoTitle, socialTitle } from "@/lib/contentSeoTitle";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let post: { slug: string; seoTitle: string | null; title: string; seoDescription: string | null; excerpt: string | null } | null = null;
  try {
    post = await prisma.contentItem.findUnique({
      where: { slug },
      select: {
        slug: true,
        seoTitle: true,
        title: true,
        seoDescription: true,
        excerpt: true,
      },
    });
  } catch {
    return {
      title: "Solo Travel Safety Blog",
      description: "Blog post temporarily unavailable.",
    };
  }
  if (!post) return {};

  const documentTitle = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt ?? "";
  const canonical = `https://yesicantravel.com/blog/${post.slug}`;
  const ogImage = ogImageForPath(`/blog/${post.slug}`);
  const ogTitle = socialTitle(post.seoTitle, post.title);

  return {
    title: absoluteSeoTitle(documentTitle),
    description,
    alternates: { canonical },
    openGraph: {
      title: ogTitle,
      description,
      url: canonical,
      type: "article",
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                width: 1000,
                height: 1500,
                alt: post.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let post:
    | {
        title: string;
        excerpt: string | null;
        bodyMarkdown: string;
        status: ContentStatus;
        slug: string;
      }
    | null = null;
  try {
    post = await prisma.contentItem.findUnique({
      where: { slug },
      select: {
        title: true,
        excerpt: true,
        bodyMarkdown: true,
        status: true,
        slug: true,
      },
    });
  } catch {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="rounded-card border border-border bg-coral-soft p-5 text-[0.9375rem] text-ink">
          This guide is temporarily unavailable while we restore the data connection.
        </p>
      </div>
    );
  }
  if (!post || post.status !== ContentStatus.published) notFound();

  const canonicalUrl = `https://yesicantravel.com/blog/${post.slug}`;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt ?? undefined,
    url: canonicalUrl,
    publisher: {
      "@type": "Organization",
      name: "Yes I Can Travel",
      url: "https://yesicantravel.com",
    },
  };

  const destinationSlug = BLOG_TO_DESTINATION_SLUG[post.slug];
  const destination = destinationSlug
    ? getDestinationBySlug(destinationSlug)
    : undefined;
  const blogSearchCta = BLOG_SEARCH_CTA[post.slug];
  const blogRelatedEvent = BLOG_RELATED_EVENTS[post.slug];
  const isSafestCitiesList =
    post.slug === "safest-cities-europe-solo-female-travellers";
  const safetyQuery = SAFETY_QUERY_PHRASE[post.slug];
  // Safety posts own the safety question in the article. Destination FAQ
  // schema is stay intent, so copying it here would split both queries.
  const destinationFaqs = safetyQuery ? undefined : destination?.faqs;
  const stayLink = destination
    ? stayIntentLinkForBlog(post.slug, destination.city)
    : null;
  const showSafetyQueryLine =
    Boolean(safetyQuery) && !titleAlreadyTargetsQuery(post.title, safetyQuery ?? "");
  const destinationPlaceId = destinationSlug
    ? getPlaceIdForDestinationSlug(destinationSlug)
    : undefined;
  const emailCaptureKind = preferredEmailCaptureKind(destination?.city);
  const showChecklistCapture = emailCaptureKind === "checklist";
  const showCityListCapture = emailCaptureKind === "city-list";

  const faqJsonLd =
    destinationFaqs && destinationFaqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: destinationFaqs.map((f) => ({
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-14">
        <article className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal">
            Solo travel safety guide
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mt-4 text-base leading-relaxed text-ink-muted">{post.excerpt}</p>
          )}

          {showSafetyQueryLine && safetyQuery && (
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink">
              Straight answer: {safetyQuery} Daytime as well as after dark.
            </p>
          )}

          {stayLink && (
            <aside className="mt-6 rounded-card border border-teal/25 bg-teal-soft/20 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-teal">
                Hotels and stays
              </p>
              <Link
                href={stayLink.href}
                className="mt-1 block font-display text-lg font-semibold text-ink hover:text-teal"
              >
                {stayLink.label}
              </Link>
              <p className="mt-1 text-[0.9375rem] text-ink-muted">{stayLink.blurb}</p>
            </aside>
          )}

          <div className="mt-5">
            <ShareButton
              title={post.title}
              path={`/blog/${post.slug}`}
              campaign={`blog_${post.slug}`}
            />
          </div>

          {/* Mobile: one email capture before the scroll — desktop uses sticky sidebar */}
          {showChecklistCapture && (
            <Card className="mt-6 p-5 lg:hidden">
              <h2 className="font-display text-base font-semibold text-ink">
                Get the safety checklist
              </h2>
              <p className="mt-1.5 text-[0.9375rem] text-ink-muted">
                Free — reception hours, arrival after dark, what to check before you book.
              </p>
              <LeadMagnetForm pagePath={`/blog/${post.slug}`} compact />
              {destination && (
                <div className="mt-3">
                  <AskChatGptCta
                    compact
                    city={destination.city}
                    citySlug={destination.slug}
                  />
                </div>
              )}
            </Card>
          )}

          {showCityListCapture && (
            <Card className="mt-6 p-5 lg:hidden">
              <EmailSignupBox
                variant="compact"
                city={destination?.city}
                placement="blog"
                pagePath={`/blog/${post.slug}`}
              />
            </Card>
          )}

          <div className="mt-8">
            <ReactMarkdown
              components={{
                h2: ({ children }) => (
                  <h2 className="mt-9 font-display text-2xl font-semibold tracking-tight text-ink">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mt-6 font-display text-lg font-semibold text-ink">{children}</h3>
                ),
                p: ({ children }) => (
                  <p className="mt-4 text-[1.0625rem] leading-[1.75] text-ink">{children}</p>
                ),
                ul: ({ children }) => (
                  <ul className="mt-4 list-disc space-y-2 pl-6 text-[1.0625rem] leading-[1.75] text-ink">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="mt-4 list-decimal space-y-2 pl-6 text-[1.0625rem] leading-[1.75] text-ink">
                    {children}
                  </ol>
                ),
                li: ({ children }) => <li>{children}</li>,
                a: ({ children, href }) => (
                  <a
                    href={enrichResultsHref(href) ?? href}
                    className="text-teal underline underline-offset-4"
                  >
                    {children}
                  </a>
                ),
              }}
            >
              {post.bodyMarkdown}
            </ReactMarkdown>
          </div>

          {blogRelatedEvent && (
            <Card className="mt-10 p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-teal">
                Peak dates nearby
              </p>
              <Link
                href={blogRelatedEvent.href}
                className="mt-1 block font-display text-lg font-semibold text-ink hover:text-teal"
              >
                {blogRelatedEvent.label}
              </Link>
              <p className="mt-1.5 text-[0.9375rem] text-ink-muted">{blogRelatedEvent.blurb}</p>
            </Card>
          )}

          {isSafestCitiesList ? (
            <SafestCitiesSearchCta className="mt-10" />
          ) : destination ? (
            <ContentSearchCta
              className="mt-10"
              city={destination.city}
              placeId={destinationPlaceId}
              aiSearch={destinationPlaceId ? undefined : destination.aiSearch}
              trackingSource={`blog_${post.slug}`}
            />
          ) : blogSearchCta ? (
            <ContentSearchCta
              className="mt-10"
              city={blogSearchCta.city}
              aiSearch={blogSearchCta.aiSearch}
              trackingSource={`blog_${post.slug}`}
            />
          ) : null}

          <Card className="mt-6 p-5">
            <div className="flex flex-wrap gap-2">
              <SecondaryLink href="/lead-magnet">Get the free checklist</SecondaryLink>
              {!destination && (
                <PrimaryLink href="/" variant="coral" size="md" fullWidth={false}>
                  Start a search
                </PrimaryLink>
              )}
            </div>
          </Card>
        </article>

        <aside className="hidden space-y-4 lg:block lg:sticky lg:top-24 lg:self-start">
          {showChecklistCapture && (
            <Card className="p-5">
              <h2 className="font-display text-base font-semibold text-ink">
                Get the safety checklist
              </h2>
              <p className="mt-1.5 text-[0.9375rem] text-ink-muted">
                A practical checklist for vetting hotels and planning arrivals.
              </p>
              <LeadMagnetForm pagePath={`/blog/${post.slug}`} compact />
              {destination && (
                <div className="mt-3">
                  <AskChatGptCta
                    compact
                    city={destination.city}
                    citySlug={destination.slug}
                  />
                </div>
              )}
            </Card>
          )}
          {showCityListCapture && (
            <Card className="p-5">
              <EmailSignupBox
                variant="compact"
                city={destination?.city}
                placement="blog"
                pagePath={`/blog/${post.slug}`}
              />
            </Card>
          )}
          <Card className="p-5">
            <h2 className="font-display text-base font-semibold text-ink">Explore next</h2>
            <ul className="mt-3 space-y-2 text-[0.9375rem]">
              <li>
                <Link href="/blog" className="text-teal underline-offset-4 hover:underline">
                  All guides
                </Link>
              </li>
              <li>
                <Link href="/popular-cities" className="text-teal underline-offset-4 hover:underline">
                  Popular cities
                </Link>
              </li>
              <li>
                <Link href="/" className="text-teal underline-offset-4 hover:underline">
                  Search stays
                </Link>
              </li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
