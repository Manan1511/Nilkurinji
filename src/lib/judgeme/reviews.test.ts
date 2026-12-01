import { describe, expect, it } from "vitest";
import { externalProductId, normalizeJudgemeReview, sortReviews, summarizeReviews, type ProductReview } from "./reviews";

const raw = (overrides: Record<string, unknown> = {}) => ({
  id: 7, rating: 5, title: "Lovely", body: "Great tea", created_at: "2026-11-01T00:00:00Z",
  hidden: false, curated: "ok", verified: "buyer", product_external_id: 101, product_handle: "premium-tea",
  reviewer: { name: "Asha", email: "private@example.com" },
  pictures: [{ hidden: false, urls: { original: "https://cdn.example/o.jpg", compact: "https://cdn.example/c.jpg" } }],
  ...overrides,
});
const review = (id: string, rating: number, createdAt: string): ProductReview => ({ id, name: id, rating, title: "", body: "x", createdAt, verified: false, photos: [] });

describe("normalizeJudgemeReview", () => {
  it("keeps a published review and never exposes the email", () => {
    const result = normalizeJudgemeReview(raw());
    expect(result?.externalProductId).toBe("101");
    expect(result?.review).toMatchObject({ name: "Asha", rating: 5, verified: true });
    expect(result?.review.photos).toEqual([{ url: "https://cdn.example/o.jpg", thumbUrl: "https://cdn.example/c.jpg" }]);
    expect(JSON.stringify(result)).not.toContain("private@example.com");
  });

  it("drops hidden, unapproved, spam and malformed reviews", () => {
    expect(normalizeJudgemeReview(raw({ hidden: true }))).toBeNull();
    expect(normalizeJudgemeReview(raw({ curated: "not-yet" }))).toBeNull();
    expect(normalizeJudgemeReview(raw({ curated: "spam" }))).toBeNull();
    expect(normalizeJudgemeReview(raw({ rating: 9 }))).toBeNull();
    expect(normalizeJudgemeReview(raw({ title: "", body: "" }))).toBeNull();
    expect(normalizeJudgemeReview(null)).toBeNull();
  });

  it("ignores hidden pictures and non-https photo URLs", () => {
    const result = normalizeJudgemeReview(raw({ pictures: [
      { hidden: true, urls: { original: "https://cdn.example/a.jpg" } },
      { urls: { original: "http://insecure.example/b.jpg" } },
      { urls: { original: "javascript:alert(1)" } },
    ] }));
    expect(result?.review.photos).toEqual([]);
  });

  it("falls back to Anonymous when the reviewer has no name", () => {
    expect(normalizeJudgemeReview(raw({ reviewer: {} }))?.review.name).toBe("Anonymous");
  });
});

describe("summarizeReviews", () => {
  it("counts each star and averages to one decimal", () => {
    const summary = summarizeReviews([review("a", 5, ""), review("b", 5, ""), review("c", 4, ""), review("d", 1, "")]);
    expect(summary).toEqual({ average: 3.8, total: 4, breakdown: { 5: 2, 4: 1, 3: 0, 2: 0, 1: 1 } });
  });

  it("handles no reviews", () => {
    expect(summarizeReviews([])).toEqual({ average: 0, total: 0, breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } });
  });
});

describe("sortReviews", () => {
  const list = [review("old5", 5, "2026-01-01T00:00:00Z"), review("new3", 3, "2026-03-01T00:00:00Z"), review("new5", 5, "2026-02-01T00:00:00Z")];

  it("sorts by recency, then rating", () => {
    expect(sortReviews(list, "recent").map((item) => item.id)).toEqual(["new3", "new5", "old5"]);
    expect(sortReviews(list, "highest").map((item) => item.id)).toEqual(["new5", "old5", "new3"]);
    expect(sortReviews(list, "lowest")[0].id).toBe("new3");
  });

  it("does not mutate the input", () => {
    sortReviews(list, "highest");
    expect(list[0].id).toBe("old5");
  });
});

describe("externalProductId", () => {
  it("extracts the numeric Shopify id", () => {
    expect(externalProductId("gid://shopify/Product/8123456789")).toBe("8123456789");
    expect(externalProductId("storefront-preview")).toBe("");
  });
});
