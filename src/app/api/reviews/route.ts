import { headers } from "next/headers";
import { createJudgemeReview } from "@/lib/judgeme/client";
import { getJudgemeConfig } from "@/lib/judgeme/config";
import { externalProductId } from "@/lib/judgeme/reviews";
import { detectImageType, validateSubmission } from "@/lib/judgeme/submission";
import { createRateLimiter } from "@/lib/rate-limit";
import { getProduct } from "@/lib/shopify/catalog";
import { getShopifyAdminConfig, uploadImageToShopifyFiles } from "@/lib/shopify/admin-files";
import { getBuyerIp } from "@/lib/shopify/server";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

class InvalidPhotoError extends Error {}

const MAX_REQUEST_BYTES = 6_000_000;
const allow = createRateLimiter({ limit: 3, windowMs: 10 * 60_000 });

function reply(body: { ok: true } | { ok: false; error: string }, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store, max-age=0" } });
}

export async function POST(request: Request): Promise<Response> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_REQUEST_BYTES) return reply({ ok: false, error: "Your photos are too large. Try smaller images." }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply({ ok: false, error: "We could not read your review. Please try again." }, 400);
  }

  // Bots fill the hidden field; answer as if it worked so they learn nothing.
  if (typeof form.get("website") === "string" && String(form.get("website")).trim() !== "") return reply({ ok: true });

  const checked = validateSubmission(form);
  if (!checked.ok) return reply({ ok: false, error: checked.error }, 400);

  const ip = getBuyerIp(await headers()) ?? "unknown";
  if (!allow(ip)) return reply({ ok: false, error: "Too many reviews from your connection. Please try again later." }, 429);

  const found = await getProduct(checked.input.handle);
  const product = found.source === "unavailable" ? null : found.data;
  if (!product || product.comingSoon) return reply({ ok: false, error: "Unknown product." }, 404);

  try {
    const pictureUrls: string[] = [];
    if (checked.photos.length && getJudgemeConfig().mode !== "mock") {
      const admin = getShopifyAdminConfig();
      if (!admin) return reply({ ok: false, error: "Photo uploads are unavailable right now. Please submit without photos." }, 503);
      const uploads = await Promise.all(checked.photos.map(async (photo, index) => {
        const bytes = new Uint8Array(await photo.arrayBuffer());
        const mimeType = detectImageType(bytes);
        if (!mimeType) throw new InvalidPhotoError();
        return uploadImageToShopifyFiles(admin, { filename: `review-${Date.now()}-${index}.${mimeType.split("/")[1]}`, mimeType, bytes });
      }));
      pictureUrls.push(...uploads);
    } else if (checked.photos.length) {
      for (const photo of checked.photos) if (!detectImageType(new Uint8Array(await photo.arrayBuffer()))) throw new InvalidPhotoError();
    }

    const siteUrl = process.env.SITE_URL ?? process.env.URL ?? "";
    await createJudgemeReview({
      externalProductId: externalProductId(product.id),
      productUrl: siteUrl ? new URL(`/products/${product.handle}`, siteUrl).toString() : "",
      name: checked.input.name,
      email: checked.input.email,
      rating: checked.input.rating,
      title: checked.input.title,
      body: checked.input.body,
      pictureUrls,
    });
    return reply({ ok: true });
  } catch (error) {
    if (error instanceof InvalidPhotoError) return reply({ ok: false, error: "Photos must be JPG, PNG or WebP images." }, 400);
    return reply({ ok: false, error: "We could not submit your review right now. Please try again later." }, 502);
  }
}
