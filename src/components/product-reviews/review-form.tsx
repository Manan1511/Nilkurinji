"use client";

import { CheckCircle2, ImagePlus, PenLine, Star, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { MAX_PHOTOS } from "@/lib/judgeme/submission";
import styles from "./product-reviews.module.css";

type Photo = { id: string; file: File; preview: string };

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIDE = 1600;

/** Phones produce 5–10 MB photos; shrink them so the upload fits the request limit. */
async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= 1_400_000) return new File([blob], `${file.name.replace(/\.\w+$/, "")}.jpg`, { type: "image/jpeg" });
  }
  throw new Error("too large");
}

export function ReviewForm({ handle, title }: { handle: string; title: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const photosRef = useRef<Photo[]>([]);
  const formId = useId();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => () => { for (const photo of photosRef.current) URL.revokeObjectURL(photo.preview); }, []);

  function updatePhotos(next: Photo[]) {
    photosRef.current = next;
    setPhotos(next);
  }

  function open() {
    dialogRef.current?.showModal();
  }

  function onClosed() {
    if (done) {
      for (const photo of photosRef.current) URL.revokeObjectURL(photo.preview);
      updatePhotos([]);
      setRating(0);
      setBody("");
      setDone(false);
    }
    setError("");
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const room = MAX_PHOTOS - photosRef.current.length;
    const chosen = Array.from(files).slice(0, Math.max(room, 0));
    if (files.length > room) setError(`You can add up to ${MAX_PHOTOS} photos.`);
    const added: Photo[] = [];
    for (const file of chosen) {
      if (!ACCEPTED.includes(file.type)) { setError("Photos must be JPG, PNG or WebP images."); continue; }
      try {
        const small = await shrinkImage(file);
        added.push({ id: `${file.name}-${file.lastModified}-${added.length}`, file: small, preview: URL.createObjectURL(small) });
      } catch {
        setError("We could not read one of your photos. Try a different image.");
      }
    }
    updatePhotos([...photosRef.current, ...added].slice(0, MAX_PHOTOS));
  }

  function removePhoto(id: string) {
    const target = photosRef.current.find((photo) => photo.id === id);
    if (target) URL.revokeObjectURL(target.preview);
    updatePhotos(photosRef.current.filter((photo) => photo.id !== id));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating) { setError("Choose a star rating."); return; }
    setError("");
    setBusy(true);
    try {
      const data = new FormData(event.currentTarget);
      data.set("handle", handle);
      data.set("rating", String(rating));
      data.delete("photos");
      for (const photo of photosRef.current) data.append("photos", photo.file);
      const response = await fetch("/api/reviews", { method: "POST", body: data });
      const result = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !result?.ok) {
        setError(result?.error ?? "We could not submit your review right now. Please try again.");
        return;
      }
      setDone(true);
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const shown = hover || rating;
  return <>
    <button type="button" className={styles.write} onClick={open}><PenLine size={16} aria-hidden="true" />Write a Review</button>
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${formId}-title`}
      onClose={onClosed}
      onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current?.close(); }}
    >
      <div className={styles.dialogInner}>
        {done ? <div className={styles.thanks} role="status">
          <CheckCircle2 aria-hidden="true" strokeWidth={1.5} />
          <h3 id={`${formId}-title`}>Thank you for your review</h3>
          <p>We received it. It will appear on this page once it has been approved.</p>
          <button type="button" className={styles.write} onClick={() => dialogRef.current?.close()}>Close</button>
        </div> : <>
          <div className={styles.dialogHead}>
            <div>
              <h3 id={`${formId}-title`}>Write a review</h3>
              <p>{title}</p>
            </div>
            <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label="Close review form"><X aria-hidden="true" /></button>
          </div>
          <form className={styles.form} onSubmit={(event) => void submit(event)} noValidate>
            <fieldset className={styles.field}>
              <legend>Your rating</legend>
              <div className={styles.rate} onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((value) => <span key={value} style={{ display: "contents" }}>
                  <input type="radio" id={`${formId}-star-${value}`} name="rating-choice" value={value} checked={rating === value} onChange={() => setRating(value)} />
                  <label htmlFor={`${formId}-star-${value}`} data-on={value <= shown} onMouseEnter={() => setHover(value)} title={`${value} star${value > 1 ? "s" : ""}`}>
                    <Star fill={value <= shown ? "currentColor" : "none"} strokeWidth={1.5} aria-hidden="true" />
                    <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{value} star{value > 1 ? "s" : ""}</span>
                  </label>
                </span>)}
              </div>
            </fieldset>
            <div className={styles.field}>
              <label htmlFor={`${formId}-name`}>Name</label>
              <input id={`${formId}-name`} name="name" type="text" maxLength={60} required autoComplete="name" />
            </div>
            <div className={styles.field}>
              <label htmlFor={`${formId}-email`}>Email <span className={styles.hint}>(never shown publicly)</span></label>
              <input id={`${formId}-email`} name="email" type="email" maxLength={120} required autoComplete="email" />
            </div>
            <div className={styles.field}>
              <label htmlFor={`${formId}-title-field`}>Review title <span className={styles.hint}>(optional)</span></label>
              <input id={`${formId}-title-field`} name="title" type="text" maxLength={100} />
            </div>
            <div className={styles.field}>
              <label htmlFor={`${formId}-body`}>Your review</label>
              <textarea id={`${formId}-body`} name="body" minLength={10} maxLength={2000} required value={body} onChange={(event) => setBody(event.target.value)} />
              <span className={styles.count}>{body.length}/2000</span>
            </div>
            <div className={styles.field}>
              <span style={{ color: "var(--forest)", fontSize: 13, fontWeight: 700 }}>Photos <span className={styles.hint}>(optional)</span></span>
              {photos.length < MAX_PHOTOS && <label className={styles.drop}>
                <ImagePlus aria-hidden="true" strokeWidth={1.5} />
                <span>Add photos</span>
                <span className={styles.hint}>Up to {MAX_PHOTOS} · JPG, PNG or WebP</span>
                <input type="file" accept={ACCEPTED.join(",")} multiple onChange={(event) => { void addPhotos(event.target.files); event.target.value = ""; }} />
              </label>}
              {photos.length > 0 && <ul className={styles.previews} aria-label="Selected photos">
                {photos.map((photo) => <li key={photo.id}>
                  <img src={photo.preview} alt="" />
                  <button type="button" onClick={() => removePhoto(photo.id)} aria-label="Remove photo"><X aria-hidden="true" /></button>
                </li>)}
              </ul>}
            </div>
            <div className={styles.trap} aria-hidden="true">
              <label>Leave this empty<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
            </div>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="submit" className={`${styles.write} ${styles.submit}`} disabled={busy}>{busy ? "Submitting…" : "Submit review"}</button>
          </form>
        </>}
      </div>
    </dialog>
  </>;
}
