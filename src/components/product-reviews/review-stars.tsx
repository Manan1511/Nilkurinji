import { Star } from "lucide-react";
import type { CSSProperties } from "react";
import styles from "./product-reviews.module.css";

export function ReviewStars({ rating, size = 16 }: { rating: number; size?: number }) {
  const filled = Math.round(rating);
  return <span className={styles.stars} role="img" aria-label={`${rating} out of 5 stars`} style={{ "--star-size": `${size}px` } as CSSProperties}>
    {[1, 2, 3, 4, 5].map((value) => <Star key={value} fill={value <= filled ? "currentColor" : "none"} strokeWidth={1.5} aria-hidden="true" />)}
  </span>;
}
