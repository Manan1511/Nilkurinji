import { afterEach, describe, expect, it, vi } from "vitest";
import { getShopifyAdminConfig, uploadImageToShopifyFiles } from "./admin-files";

const env = {
  SHOPIFY_STORE_DOMAIN: "Shop.myshopify.com",
  SHOPIFY_API_VERSION: "2026-10",
  SHOPIFY_ADMIN_CLIENT_ID: "client-id",
  SHOPIFY_ADMIN_CLIENT_SECRET: "client-secret",
};

describe("getShopifyAdminConfig", () => {
  it("needs the store, API version and both client credentials", () => {
    expect(getShopifyAdminConfig(env)).toEqual({ storeDomain: "shop.myshopify.com", apiVersion: "2026-10", clientId: "client-id", clientSecret: "client-secret" });
    expect(getShopifyAdminConfig({ ...env, SHOPIFY_ADMIN_CLIENT_SECRET: "" })).toBeNull();
    expect(getShopifyAdminConfig({ ...env, SHOPIFY_ADMIN_CLIENT_ID: undefined })).toBeNull();
  });
});

afterEach(() => vi.unstubAllGlobals());

describe("uploadImageToShopifyFiles", () => {
  it("signs in once with client credentials and reuses the token", async () => {
    const config = getShopifyAdminConfig(env)!;
    const tokenCalls: unknown[] = [];
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const target = String(url);
      if (target.endsWith("/admin/oauth/access_token")) {
        tokenCalls.push(JSON.parse(String(init?.body)));
        return json({ access_token: "shpat_test", expires_in: 86399 });
      }
      if (target.includes("/graphql.json")) {
        expect((init?.headers as Record<string, string>)["X-Shopify-Access-Token"]).toBe("shpat_test");
        const { query } = JSON.parse(String(init?.body)) as { query: string };
        if (query.includes("stagedUploadsCreate")) return json({ data: { stagedUploadsCreate: { stagedTargets: [{ url: "https://upload.example/x", resourceUrl: "https://upload.example/r", parameters: [] }], userErrors: [] } } });
        if (query.includes("fileCreate")) return json({ data: { fileCreate: { files: [{ id: "gid://shopify/MediaImage/1" }], userErrors: [] } } });
        return json({ data: { node: { fileStatus: "READY", image: { url: "https://cdn.shopify.com/review.jpg" } } } });
      }
      return new Response("", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const file = { filename: "a.jpg", mimeType: "image/jpeg", bytes: new Uint8Array([1, 2, 3]) };
    expect(await uploadImageToShopifyFiles(config, file)).toBe("https://cdn.shopify.com/review.jpg");
    await uploadImageToShopifyFiles(config, file);

    expect(tokenCalls).toEqual([{ client_id: "client-id", client_secret: "client-secret", grant_type: "client_credentials" }]);
  });
});
