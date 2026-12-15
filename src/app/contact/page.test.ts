import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ContactPage from "@/app/contact/page";

describe("unavailable contact page", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("keeps missing contact information shopper-facing", async () => {
    vi.stubEnv("SHOPIFY_MODE", "live");
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "nilkurinji-jcqze5tu.myshopify.com");
    vi.stubEnv("SHOPIFY_API_VERSION", "2026-10");
    vi.stubEnv("SHOPIFY_STOREFRONT_PRIVATE_TOKEN", "");
    const markup = renderToStaticMarkup(await ContactPage());

    expect(markup).not.toContain("Shopify");
    expect(markup).not.toContain("incomplete");
    expect(markup).toContain("Contact information is temporarily unavailable.");
    expect(markup).toContain('href="/shop"');
  });

  it("renders clickable WhatsApp enquiries, email, and social links", async () => {
    vi.stubEnv("SHOPIFY_MODE", "preview");
    const markup = renderToStaticMarkup(await ContactPage());

    expect(markup).toContain('href="https://wa.me/918360665870"');
    expect(markup).toContain('href="https://wa.me/917009480120"');
    expect(markup).toContain("+91 8360665870");
    expect(markup).toContain("+91 7009480120");
    expect(markup).toContain('href="mailto:officialnilkurinji@gmail.com"');
    expect(markup).toContain("officialnilkurinji@gmail.com");
    expect(markup).toContain("https://www.instagram.com/nilkurinji_premium_");
    expect(markup).toContain("https://youtube.com/@nilkurinjipremium?si=5ZEi4tbvq_xO9dbC");
    expect(markup).toContain("https://www.linkedin.com/company/nilkurinji-premium/");
  });
});
