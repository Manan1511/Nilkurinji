import { headers } from "next/headers";
import { normalizeSearchQuery } from "@/lib/search/query";
import { CATEGORIES } from "@/lib/site-config";
import { getStorefrontMode } from "@/lib/shopify/mode";
import {
  COLLECTION_BY_HANDLE_QUERY,
  PRODUCT_BY_HANDLE_QUERY,
  PRODUCTS_QUERY,
  RECOMMENDATIONS_QUERY,
  SEARCH_QUERY,
} from "@/lib/shopify/queries";
import { getPreviewCollection, getPreviewProduct, PREVIEW_PRODUCTS } from "@/lib/shopify/preview";
import { normalizeProduct } from "@/lib/shopify/normalize";
import { getBuyerIp, shopifyQuery } from "@/lib/shopify/server";
import type { StorefrontCollection, StorefrontData, StorefrontProduct } from "@/lib/shopify/types";
import { featuredProductsFirst, isComingSoonTea } from "@/lib/product-presentation";

const MASALA_COMING_SOON_HANDLE = "nilkurinji-premium-masala-tea";
const MASALA_COMING_SOON_PRODUCT: StorefrontProduct = {
  id: "storefront-coming-soon-masala-tea",
  handle: MASALA_COMING_SOON_HANDLE,
  title: "Nilkurinji Premium Masala Tea",
  description: "Coming soon.",
  productType: "Tea",
  vendor: "Nilkurinji",
  tags: [],
  featuredImage: null,
  images: [],
  variants: [],
  priceRange: null,
  collectionHandles: ["tea"],
  faqs: [],
  approvedReviews: [],
  teaProfile: null,
  howItsMade: null,
  details: "Coming soon.",
  isPreview: false,
  comingSoon: true,
};

function includeMasalaComingSoon(products: StorefrontProduct[]): StorefrontProduct[] {
  return products.some((product) => isComingSoonTea(product))
    ? products
    : [...products, MASALA_COMING_SOON_PRODUCT];
}

type ProductConnection = { nodes: Parameters<typeof normalizeProduct>[0][] };
type RawCollection = {
  id: string;
  handle: string;
  title: string;
  description: string;
  image?: StorefrontCollection["image"];
  products: ProductConnection;
};

async function currentBuyerIp(): Promise<string | undefined> {
  return getBuyerIp(await headers());
}

function unavailable<T>(reason: string): StorefrontData<T> {
  return { source: "unavailable", data: null, reason };
}

function handlePreviewProducts(handle: string): StorefrontProduct[] {
  return PREVIEW_PRODUCTS.filter((product) => product.collectionHandles.includes(handle));
}

export async function getProducts(): Promise<StorefrontData<StorefrontProduct[]>> {
  const mode = getStorefrontMode();
  if (mode.mode === "preview") return { source: "preview", data: PREVIEW_PRODUCTS };
  if (mode.mode === "unavailable") return unavailable(mode.reason);

  try {
    const data = await shopifyQuery<{ products: ProductConnection }>(PRODUCTS_QUERY, {
      first: 20,
      sortKey: "BEST_SELLING",
      reverse: false,
    }, { buyerIp: await currentBuyerIp(), tags: ["shopify-products"] });
    return { source: "shopify", data: includeMasalaComingSoon(data.products.nodes.map(normalizeProduct)) };
  } catch {
    return unavailable("The live Shopify catalog is unavailable right now.");
  }
}

export async function getCollection(handle: string): Promise<StorefrontData<StorefrontCollection | null>> {
  const mode = getStorefrontMode();
  if (mode.mode === "preview") return { source: "preview", data: getPreviewCollection(handle) };
  if (mode.mode === "unavailable") return unavailable(mode.reason);
  if (!CATEGORIES.some((category) => category.handle === handle)) return { source: "shopify", data: null };

  try {
    const data = await shopifyQuery<{ collection: RawCollection | null }>(COLLECTION_BY_HANDLE_QUERY, { handle }, {
      buyerIp: await currentBuyerIp(),
      tags: ["shopify-products", `shopify-collection-${handle}`],
    });
    const collection = data.collection;
    return {
      source: "shopify",
      data: collection ? {
        id: collection.id,
        handle: collection.handle,
        title: collection.title,
        description: collection.description,
        image: collection.image ?? null,
        products: handle === "tea"
          ? includeMasalaComingSoon(collection.products.nodes.map(normalizeProduct))
          : collection.products.nodes.map(normalizeProduct),
      } : null,
    };
  } catch {
    return unavailable("This Shopify collection is temporarily unavailable.");
  }
}

export async function getProduct(handle: string): Promise<StorefrontData<StorefrontProduct | null>> {
  const mode = getStorefrontMode();
  if (mode.mode === "preview") {
    const product = getPreviewProduct(handle);
    return { source: "preview", data: product };
  }
  if (mode.mode === "unavailable") return unavailable(mode.reason);

  try {
    const data = await shopifyQuery<{ product: Parameters<typeof normalizeProduct>[0] | null }>(
      PRODUCT_BY_HANDLE_QUERY,
      { handle },
      { buyerIp: await currentBuyerIp(), tags: ["shopify-products", `shopify-product-${handle}`] },
    );
    const product = data.product ? normalizeProduct(data.product) : handle === MASALA_COMING_SOON_HANDLE ? MASALA_COMING_SOON_PRODUCT : null;
    return { source: "shopify", data: product };
  } catch {
    return unavailable("This Shopify product is temporarily unavailable.");
  }
}

export async function searchProducts(term: string): Promise<StorefrontData<StorefrontProduct[]>> {
  const query = normalizeSearchQuery(term);
  const mode = getStorefrontMode();
  if (!query) {
    if (mode.mode === "preview") return { source: "preview", data: [] };
    if (mode.mode === "unavailable") return unavailable(mode.reason);
    return { source: "shopify", data: [] };
  }
  if (mode.mode === "preview") {
    return { source: "preview", data: PREVIEW_PRODUCTS.filter((product) => product.title.toLowerCase().includes(query.toLowerCase())) };
  }
  if (mode.mode === "unavailable") return unavailable(mode.reason);

  try {
    const data = await shopifyQuery<{ search: { nodes: Parameters<typeof normalizeProduct>[0][] } }>(
      SEARCH_QUERY,
      { query, first: 20 },
      { buyerIp: await currentBuyerIp(), tags: ["shopify-search"] },
    );
    const products = data.search.nodes.map(normalizeProduct);
    const includeTeaser = /\bmasala\b/.test(query.toLowerCase()) && !products.some((product) => isComingSoonTea(product));
    return { source: "shopify", data: includeTeaser ? [...products, MASALA_COMING_SOON_PRODUCT] : products };
  } catch {
    return unavailable("Shopify search is temporarily unavailable.");
  }
}

function dedupeOtherProducts(current: StorefrontProduct, candidates: StorefrontProduct[]): StorefrontProduct[] {
  const seenIds = new Set<string>([current.id]);
  const seenHandles = new Set<string>([current.handle]);
  const unique: StorefrontProduct[] = [];
  for (const item of candidates) {
    if (seenIds.has(item.id) || seenHandles.has(item.handle)) continue;
    seenIds.add(item.id);
    seenHandles.add(item.handle);
    unique.push(item);
  }
  return featuredProductsFirst(unique);
}

export async function getRecommendations(product: StorefrontProduct): Promise<StorefrontData<StorefrontProduct[]>> {
  const mode = getStorefrontMode();
  if (mode.mode === "preview") {
    const primaryHandle = product.collectionHandles[0] ?? "";
    const sameCollection = primaryHandle ? handlePreviewProducts(primaryHandle) : [];
    const combined = dedupeOtherProducts(product, [...sameCollection, ...PREVIEW_PRODUCTS]);
    return { source: "preview", data: combined };
  }
  if (mode.mode === "unavailable") return unavailable(mode.reason);

  try {
    const data = await shopifyQuery<{ productRecommendations: Parameters<typeof normalizeProduct>[0][] | null }>(
      RECOMMENDATIONS_QUERY,
      { productId: product.id },
      { buyerIp: await currentBuyerIp(), tags: ["shopify-products", `shopify-recommendations-${product.handle}`] },
    );
    const recommended = (data.productRecommendations ?? []).map(normalizeProduct);
    let combined = dedupeOtherProducts(product, recommended);

    const primaryCollection = product.collectionHandles.find((handle) => CATEGORIES.some((category) => category.handle === handle))
      ?? product.collectionHandles[0];
    if (combined.length < 4 && primaryCollection) {
      const collection = await getCollection(primaryCollection);
      if (collection.source === "shopify" && collection.data) {
        combined = dedupeOtherProducts(product, [...combined, ...collection.data.products]);
      }
    }

    if (combined.length < 3) {
      const catalog = await getProducts();
      if (catalog.source === "shopify") {
        combined = dedupeOtherProducts(product, [...combined, ...catalog.data]);
      }
    }

    return { source: "shopify", data: combined };
  } catch {
    return unavailable("Shopify recommendations are temporarily unavailable.");
  }
}
