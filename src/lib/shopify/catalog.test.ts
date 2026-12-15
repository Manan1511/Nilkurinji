import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/shopify/server", () => ({ shopifyQuery: vi.fn(), getBuyerIp: () => undefined }));
import { getProduct, getProducts, getRecommendations } from "./catalog";
import { shopifyQuery } from "@/lib/shopify/server";

describe("storefront catalog scope", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("returns every supported category in preview mode", async () => {
    vi.stubEnv("SHOPIFY_MODE", "preview");

    const result = await getProducts();

    expect(result.source).toBe("preview");
    if (result.source === "unavailable") throw new Error("Preview catalog should be available");
    expect(result.data.map(({ collectionHandles }) => collectionHandles)).toEqual(
      expect.arrayContaining([["tea"], ["tea-bags"]]),
    );
    expect(result.data.map((product) => product.collectionHandles[0])).toEqual(
      expect.arrayContaining(["tea", "tea-bags", "rice", "snacks", "other-foods"]),
    );
  });

  it("returns other tea flavours and avoids duplicating the current product", async () => {
    vi.stubEnv("SHOPIFY_MODE", "preview");
    const productResult = await getProduct("preview-tea-1");
    expect(productResult.source).toBe("preview");
    if (productResult.source === "unavailable" || !productResult.data) throw new Error("Expected preview tea product");

    const recommendations = await getRecommendations(productResult.data);
    expect(recommendations.source).toBe("preview");
    if (recommendations.source === "unavailable") throw new Error("Expected recommendations");
    expect(recommendations.data.length).toBeGreaterThanOrEqual(2);
    expect(recommendations.data.some((item) => item.id === productResult.data?.id)).toBe(false);
  });

  it("fills remaining tea flavours from the tea collection when Shopify recommendations are sparse", async () => {
    vi.stubEnv("SHOPIFY_MODE", "live");
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "nilkurinji-jcqze5tu.myshopify.com");
    vi.stubEnv("SHOPIFY_API_VERSION", "2026-10");
    vi.stubEnv("SHOPIFY_STOREFRONT_PRIVATE_TOKEN", "test-token-with-at-least-sixteen-chars");

    const rawProduct = (handle: string, title: string) => ({
      id: `gid://shopify/Product/${handle}`,
      handle,
      title,
      description: "",
      productType: "Tea",
      vendor: "Nilkurinji",
      tags: [],
      availableForSale: true,
      featuredImage: null,
      images: { nodes: [] },
      priceRange: { minVariantPrice: { amount: "429.00", currencyCode: "INR" }, maxVariantPrice: { amount: "649.00", currencyCode: "INR" } },
      variants: { nodes: [] },
      collections: { nodes: [{ handle: "tea" }] },
    });

    vi.mocked(shopifyQuery)
      .mockResolvedValueOnce({ productRecommendations: [rawProduct("premium-tea", "Nilkurinji Premium Classic Tea")] })
      .mockResolvedValueOnce({
        collection: {
          id: "gid://shopify/Collection/tea",
          handle: "tea",
          title: "Tea",
          description: "",
          image: null,
          products: {
            nodes: [
              rawProduct("premium-tea", "Nilkurinji Premium Classic Tea"),
              rawProduct("rose-tea", "Nilkurinji Premium Rose Tea"),
              rawProduct("elaichi-tea", "Nilkurinji Premium Elaichi Tea"),
            ],
          },
        },
      });

    const result = await getRecommendations({
      id: "gid://shopify/Product/elaichi-tea",
      handle: "elaichi-tea",
      title: "Nilkurinji Premium Elaichi Tea",
      description: "",
      productType: "Tea",
      vendor: "Nilkurinji",
      tags: [],
      featuredImage: null,
      images: [],
      variants: [],
      priceRange: null,
      collectionHandles: ["frontpage", "tea"],
      faqs: [],
      approvedReviews: [],
      teaProfile: null,
      howItsMade: null,
      details: "",
      isPreview: false,
      comingSoon: false,
    });

    expect(result.source).toBe("shopify");
    if (result.source === "unavailable") throw new Error("Expected live recommendations");
    expect(result.data.map((item) => item.handle)).toEqual(["premium-tea", "rose-tea", "nilkurinji-premium-masala-tea"]);
  });
});
