import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MOCK_REVIEWS } from "@/lib/judgeme/mock";
import { summarizeReviews, type ProductReviewData } from "@/lib/judgeme/reviews";
import { ProductReviews } from "./product-reviews";

const ready = (handle: string): ProductReviewData => ({ status: "ready", reviews: MOCK_REVIEWS[handle], summary: summarizeReviews(MOCK_REVIEWS[handle]), canWrite: true });
const render = (data: ProductReviewData) => renderToStaticMarkup(createElement(ProductReviews, { handle: "premium-tea", title: "Premium Classic Tea", data }));

describe("product reviews section", () => {
  it("shows the average, total, star breakdown, one write button and the reviews", () => {
    const html = render(ready("premium-tea"));
    expect(html).toContain("Customer Reviews");
    expect(html).toContain("4.4");
    expect(html).toContain("5 reviews");
    for (const star of [5, 4, 3, 2, 1]) expect(html).toContain(`${star} star:`);
    expect(html.match(/Write a Review/g)).toHaveLength(1);
    expect(html).toContain("Sort by");
    expect(html).toContain("Rituparna B.");
    expect(html).toContain("/images/reviews/review-01.jpeg");
  });

  it("shows an empty state with the write button when a product has no reviews", () => {
    const html = render(ready("elaichi-tea"));
    expect(html).toContain("No reviews yet");
    expect(html).toContain("Write a Review");
    expect(html).not.toContain("Sort by");
  });

  it("hides the write button when reviews are unavailable", () => {
    const html = render({ status: "unavailable" });
    expect(html).toContain("temporarily unavailable");
    expect(html).not.toContain("Write a Review");
  });
});
