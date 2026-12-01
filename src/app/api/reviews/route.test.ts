import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/shopify/server", () => ({ getBuyerIp: vi.fn(() => undefined) }));
vi.mock("@/lib/shopify/catalog", () => ({ getProduct: vi.fn() }));
vi.mock("@/lib/judgeme/client", () => ({ createJudgemeReview: vi.fn(async () => "created") }));
vi.mock("@/lib/judgeme/config", () => ({ getJudgemeConfig: vi.fn(() => ({ mode: "mock" })) }));
vi.mock("@/lib/shopify/admin-files", () => ({ getShopifyAdminConfig: vi.fn(() => null), uploadImageToShopifyFiles: vi.fn() }));
const allow = vi.hoisted(() => vi.fn(() => true));
vi.mock("@/lib/rate-limit", () => ({ createRateLimiter: () => allow }));

import { createJudgemeReview } from "@/lib/judgeme/client";
import { getJudgemeConfig } from "@/lib/judgeme/config";
import { getProduct } from "@/lib/shopify/catalog";
import { makeProduct } from "../../../../test/fixtures/storefront";
import { POST } from "./route";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);

function submit(values: Record<string, string> = {}, photos: File[] = []) {
  const form = new FormData();
  const base = { handle: "premium-tea", rating: "5", name: "Asha", email: "asha@example.com", title: "", body: "A really lovely cup of tea." };
  for (const [key, value] of Object.entries({ ...base, ...values })) form.set(key, value);
  for (const photo of photos) form.append("photos", photo);
  return POST(new Request("http://localhost/api/reviews", { method: "POST", body: form }));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getProduct).mockResolvedValue({ source: "preview", data: makeProduct({ handle: "premium-tea" }) });
});

describe("review submission endpoint", () => {
  it("sends a valid review to Judge.me", async () => {
    const response = await submit();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(createJudgemeReview).toHaveBeenCalledWith(expect.objectContaining({ rating: 5, name: "Asha", externalProductId: "101", pictureUrls: [] }));
  });

  it("silently ignores honeypot submissions", async () => {
    const response = await submit({ website: "http://spam.example" });
    expect(await response.json()).toEqual({ ok: true });
    expect(createJudgemeReview).not.toHaveBeenCalled();
  });

  it("rejects invalid input before touching any service", async () => {
    const response = await submit({ rating: "9" });
    expect(response.status).toBe(400);
    expect(getProduct).not.toHaveBeenCalled();
    expect(createJudgemeReview).not.toHaveBeenCalled();
  });

  it("rejects unknown and coming-soon products", async () => {
    vi.mocked(getProduct).mockResolvedValueOnce({ source: "preview", data: null });
    expect((await submit()).status).toBe(404);
    vi.mocked(getProduct).mockResolvedValueOnce({ source: "preview", data: makeProduct({ comingSoon: true }) });
    expect((await submit()).status).toBe(404);
  });

  it("rejects files that are not real images", async () => {
    const fake = new File([new TextEncoder().encode("<svg onload=alert(1)>")], "x.jpg", { type: "image/jpeg" });
    const response = await submit({}, [fake]);
    expect(response.status).toBe(400);
    expect(createJudgemeReview).not.toHaveBeenCalled();
  });

  it("accepts real images in mock mode without uploading", async () => {
    const response = await submit({}, [new File([JPEG], "ok.jpg", { type: "image/jpeg" })]);
    expect(response.status).toBe(200);
  });

  it("refuses photos in live mode when Shopify Files access is not configured", async () => {
    vi.mocked(getJudgemeConfig).mockReturnValueOnce({ mode: "live", shopDomain: "s.myshopify.com", privateToken: "abcdefgh1234" });
    const response = await submit({}, [new File([JPEG], "ok.jpg", { type: "image/jpeg" })]);
    expect(response.status).toBe(503);
    expect(createJudgemeReview).not.toHaveBeenCalled();
  });

  it("rate limits repeated submissions", async () => {
    allow.mockReturnValueOnce(false);
    const response = await submit();
    expect(response.status).toBe(429);
    expect(createJudgemeReview).not.toHaveBeenCalled();
  });
});
