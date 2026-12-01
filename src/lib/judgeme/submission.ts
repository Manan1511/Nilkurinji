export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 1_500_000;
export const MAX_TOTAL_PHOTO_BYTES = 4_000_000;

export type ReviewInput = { handle: string; rating: number; name: string; email: string; title: string; body: string };
export type ValidatedSubmission =
  | { ok: true; input: ReviewInput; photos: File[] }
  | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function field(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Checks the real file signature, not the client-supplied type. */
export function detectImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export function validateSubmission(form: FormData): ValidatedSubmission {
  const rating = Number(field(form, "rating"));
  const name = field(form, "name");
  const email = field(form, "email");
  const title = field(form, "title");
  const body = field(form, "body");
  const handle = field(form, "handle");

  if (!/^[a-z0-9][a-z0-9-]{0,127}$/i.test(handle)) return { ok: false, error: "Unknown product." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: "Choose a star rating." };
  if (name.length < 1 || name.length > 60) return { ok: false, error: "Enter your name (up to 60 characters)." };
  if (!EMAIL_PATTERN.test(email) || email.length > 120) return { ok: false, error: "Enter a valid email address." };
  if (title.length > 100) return { ok: false, error: "Keep the title under 100 characters." };
  if (body.length < 10 || body.length > 2000) return { ok: false, error: "Write between 10 and 2000 characters." };

  const photos = form.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0);
  if (photos.length > MAX_PHOTOS) return { ok: false, error: `Add up to ${MAX_PHOTOS} photos.` };
  if (photos.some((photo) => photo.size > MAX_PHOTO_BYTES) || photos.reduce((sum, photo) => sum + photo.size, 0) > MAX_TOTAL_PHOTO_BYTES) {
    return { ok: false, error: "Photos are too large. Try smaller images." };
  }
  return { ok: true, input: { handle, rating, name, email, title, body }, photos };
}
