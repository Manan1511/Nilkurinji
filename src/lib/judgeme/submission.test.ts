import { describe, expect, it } from "vitest";
import { detectImageType, validateSubmission } from "./submission";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);

function form(values: Record<string, string> = {}, photos: File[] = []) {
  const data = new FormData();
  const base = { handle: "premium-tea", rating: "5", name: "Asha", email: "asha@example.com", title: "Lovely", body: "A really lovely cup of tea." };
  for (const [key, value] of Object.entries({ ...base, ...values })) data.set(key, value);
  for (const photo of photos) data.append("photos", photo);
  return data;
}
const photo = (size = 100) => new File([new Uint8Array(size)], "p.jpg", { type: "image/jpeg" });

describe("validateSubmission", () => {
  it("accepts a valid review without photos", () => {
    const result = validateSubmission(form());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.input).toMatchObject({ handle: "premium-tea", rating: 5, name: "Asha" });
  });

  it.each([
    [{ rating: "0" }, "star"],
    [{ rating: "5.5" }, "star"],
    [{ name: "" }, "name"],
    [{ email: "nope" }, "email"],
    [{ body: "short" }, "characters"],
    [{ body: "x".repeat(2001) }, "characters"],
    [{ title: "t".repeat(101) }, "title"],
    [{ handle: "../etc" }, "product"],
  ])("rejects %j", (values, hint) => {
    const result = validateSubmission(form(values));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.toLowerCase()).toContain(hint);
  });

  it("limits photo count and size", () => {
    expect(validateSubmission(form({}, [photo(), photo(), photo(), photo()])).ok).toBe(false);
    expect(validateSubmission(form({}, [photo(1_600_000)])).ok).toBe(false);
    expect(validateSubmission(form({}, [photo(1_400_000), photo(1_400_000), photo(1_400_000)])).ok).toBe(false);
    expect(validateSubmission(form({}, [photo(), photo()])).ok).toBe(true);
  });
});

describe("detectImageType", () => {
  it("reads the real file signature, not the claimed type", () => {
    expect(detectImageType(JPEG)).toBe("image/jpeg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe("image/png");
    expect(detectImageType(new TextEncoder().encode("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});
