import "server-only";

import { MOCK_REVIEWS } from "@/lib/judgeme/mock";
import { getJudgemeConfig, type JudgemeConfig } from "@/lib/judgeme/config";
import { externalProductId, normalizeJudgemeReview, summarizeReviews, type ProductReview, type ProductReviewData, type StoreReview } from "@/lib/judgeme/reviews";

const READ_URL = "https://api.judge.me/api/v1/reviews";
const WRITE_URL = "https://judge.me/api/v1/reviews";
const PER_PAGE = 100;
const MAX_PAGES = 5;
export const JUDGEME_TAG = "judgeme-reviews";

type LiveConfig = Extract<JudgemeConfig, { mode: "live" }>;

async function fetchReviewPage(config: LiveConfig, page: number): Promise<unknown[]> {
  const url = new URL(READ_URL);
  url.searchParams.set("shop_domain", config.shopDomain);
  url.searchParams.set("api_token", config.privateToken);
  url.searchParams.set("per_page", String(PER_PAGE));
  url.searchParams.set("page", String(page));
  const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "force-cache", next: { revalidate: 300, tags: [JUDGEME_TAG] } });
  if (!response.ok) throw new Error(`Judge.me request failed (${response.status}).`);
  const payload = await response.json() as { reviews?: unknown };
  return Array.isArray(payload.reviews) ? payload.reviews : [];
}

/** One cached read of the shop's reviews; every product page filters from it. */
async function fetchStoreReviews(config: LiveConfig): Promise<StoreReview[]> {
  const found: StoreReview[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const raw = await fetchReviewPage(config, page);
    for (const item of raw) {
      const review = normalizeJudgemeReview(item);
      if (review) found.push(review);
    }
    if (raw.length < PER_PAGE) break;
  }
  return found;
}

function ready(reviews: ProductReview[]): ProductReviewData {
  return { status: "ready", reviews, summary: summarizeReviews(reviews), canWrite: true };
}

export async function getProductReviews(product: { id: string; handle: string }): Promise<ProductReviewData> {
  const config = getJudgemeConfig();
  if (config.mode === "mock") return ready(MOCK_REVIEWS[product.handle] ?? []);
  if (config.mode === "unavailable") return { status: "unavailable" };

  try {
    const externalId = externalProductId(product.id);
    const all = await fetchStoreReviews(config);
    return ready(all
      .filter((item) => (externalId && item.externalProductId === externalId) || item.productHandle === product.handle)
      .map((item) => item.review));
  } catch {
    return { status: "unavailable" };
  }
}

export type NewReview = {
  externalProductId: string;
  productUrl: string;
  name: string;
  email: string;
  rating: number;
  title: string;
  body: string;
  pictureUrls: string[];
};

/** Sends a customer review to Judge.me. It stays hidden until approved in Judge.me. */
export async function createJudgemeReview(review: NewReview): Promise<"created" | "mock"> {
  const config = getJudgemeConfig();
  if (config.mode === "mock") return "mock";
  if (config.mode === "unavailable") throw new Error(config.reason);

  const response = await fetch(WRITE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      shop_domain: config.shopDomain,
      api_token: config.privateToken,
      platform: "shopify",
      id: review.externalProductId,
      url: review.productUrl,
      name: review.name,
      email: review.email,
      rating: review.rating,
      title: review.title,
      body: review.body,
      picture_urls: Object.fromEntries(review.pictureUrls.map((url, index) => [String(index), url])),
    }),
  });
  if (!response.ok) throw new Error(`Judge.me rejected the review (${response.status}).`);
  return "created";
}
