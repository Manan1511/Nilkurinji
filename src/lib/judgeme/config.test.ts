import { describe, expect, it } from "vitest";
import { resolveJudgemeConfig } from "./config";

describe("resolveJudgemeConfig", () => {
  it("uses fixtures when mock is requested or nothing is configured outside production", () => {
    expect(resolveJudgemeConfig({ JUDGEME_MODE: "mock" })).toEqual({ mode: "mock" });
    expect(resolveJudgemeConfig({ NODE_ENV: "development" })).toEqual({ mode: "mock" });
  });

  it("never mocks in production", () => {
    expect(resolveJudgemeConfig({ NODE_ENV: "production" }).mode).toBe("unavailable");
  });

  it("goes live with a valid shop domain and token", () => {
    expect(resolveJudgemeConfig({ JUDGEME_SHOP_DOMAIN: "Shop.myshopify.com", JUDGEME_PRIVATE_TOKEN: "abcdefgh1234" }))
      .toEqual({ mode: "live", shopDomain: "shop.myshopify.com", privateToken: "abcdefgh1234" });
  });

  it("reports incomplete or invalid live configuration instead of falling back", () => {
    expect(resolveJudgemeConfig({ JUDGEME_MODE: "live", NODE_ENV: "development" }).mode).toBe("unavailable");
    expect(resolveJudgemeConfig({ JUDGEME_PRIVATE_TOKEN: "abcdefgh1234" }).mode).toBe("unavailable");
    expect(resolveJudgemeConfig({ JUDGEME_SHOP_DOMAIN: "evil.example.com", JUDGEME_PRIVATE_TOKEN: "abcdefgh1234" }).mode).toBe("unavailable");
    expect(resolveJudgemeConfig({ JUDGEME_MODE: "banana" }).mode).toBe("unavailable");
  });
});
