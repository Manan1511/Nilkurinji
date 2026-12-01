export type ReviewPhoto = { url: string; thumbUrl: string };

export type ProductReview = {
  id: string;
  name: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
  verified: boolean;
  photos: ReviewPhoto[];
};

export type RatingBreakdown = Record<1 | 2 | 3 | 4 | 5, number>;
export type ReviewSummary = { average: number; total: number; breakdown: RatingBreakdown };
export type ReviewSort = "recent" | "highest" | "lowest";

export type ProductReviewData =
  | { status: "ready"; reviews: ProductReview[]; summary: ReviewSummary; canWrite: boolean }
  | { status: "unavailable" };

/** A normalized review plus the product keys Judge.me reports it against. */
export type StoreReview = { externalProductId: string; productHandle: string; review: ProductReview };

export const REVIEW_SORTS: { value: ReviewSort; label: string }[] = [
  { value: "recent", label: "Most recent" },
  { value: "highest", label: "Highest rated" },
  { value: "lowest", label: "Lowest rated" },
];

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.startsWith("//") ? `https:${value}` : value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

/**
 * Converts one raw Judge.me review into our shape. Returns null for anything
 * that must not be shown: hidden, spam, not yet curated, or malformed reviews.
 */
export function normalizeJudgemeReview(raw: unknown): StoreReview | null {
  const item = record(raw);
  const rating = Number(item.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  if (item.hidden === true) return null;
  if (typeof item.curated === "string" && item.curated !== "ok") return null;

  const body = text(item.body, 4000);
  const title = text(item.title, 200);
  if (!body && !title) return null;

  const createdAt = typeof item.created_at === "string" && !Number.isNaN(Date.parse(item.created_at)) ? item.created_at : "";
  const photos = (Array.isArray(item.pictures) ? item.pictures : []).flatMap((picture): ReviewPhoto[] => {
    const entry = record(picture);
    if (entry.hidden === true) return [];
    const urls = record(entry.urls);
    const url = httpsUrl(urls.huge) ?? httpsUrl(urls.original) ?? httpsUrl(urls.compact);
    if (!url) return [];
    return [{ url, thumbUrl: httpsUrl(urls.compact) ?? httpsUrl(urls.small) ?? url }];
  }).slice(0, 6);

  return {
    externalProductId: String(item.product_external_id ?? ""),
    productHandle: text(item.product_handle, 200),
    review: {
      id: String(item.id ?? `${createdAt}-${title}`),
      name: text(record(item.reviewer).name, 80) || "Anonymous",
      rating,
      title,
      body,
      createdAt,
      verified: typeof item.verified === "string" ? item.verified !== "nothing" : item.verified === true,
      photos,
    },
  };
}

export function summarizeReviews(reviews: ProductReview[]): ReviewSummary {
  const breakdown: RatingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const review of reviews) {
    breakdown[review.rating as 1 | 2 | 3 | 4 | 5] += 1;
    sum += review.rating;
  }
  const total = reviews.length;
  return { average: total ? Math.round((sum / total) * 10) / 10 : 0, total, breakdown };
}

function time(review: ProductReview): number {
  const value = Date.parse(review.createdAt);
  return Number.isNaN(value) ? 0 : value;
}

export function sortReviews(reviews: ProductReview[], order: ReviewSort): ProductReview[] {
  const byRecent = (a: ProductReview, b: ProductReview) => time(b) - time(a);
  return [...reviews].sort(order === "highest" ? (a, b) => b.rating - a.rating || byRecent(a, b)
    : order === "lowest" ? (a, b) => a.rating - b.rating || byRecent(a, b)
    : byRecent);
}

export function formatReviewDate(value: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return "";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(parsed);
}

/** Shopify GIDs look like gid://shopify/Product/123; Judge.me uses the number. */
export function externalProductId(shopifyId: string): string {
  return /(\d+)$/.exec(shopifyId)?.[1] ?? "";
}
