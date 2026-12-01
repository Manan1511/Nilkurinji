"use client";

import { BadgeCheck } from "lucide-react";
import { useState } from "react";
import { formatReviewDate, REVIEW_SORTS, sortReviews, type ProductReview, type ReviewSort } from "@/lib/judgeme/reviews";
import { ReviewStars } from "./review-stars";
import styles from "./product-reviews.module.css";

const PAGE_SIZE = 5;

export function ReviewList({ reviews }: { reviews: ProductReview[] }) {
  const [order, setOrder] = useState<ReviewSort>("recent");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const sorted = sortReviews(reviews, order);
  const shown = sorted.slice(0, visible);
  const remaining = sorted.length - shown.length;

  return <div>
    <div className={styles.toolbar}>
      <h3 className={styles.listTitle}>Reviews ({sorted.length})</h3>
      <label className={styles.sort}>
        <span className={styles.srOnly}>Sort by</span>
        <select value={order} onChange={(event) => { setOrder(event.target.value as ReviewSort); setVisible(PAGE_SIZE); }}>
          {REVIEW_SORTS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
    <ul className={styles.list} aria-live="polite">
      {shown.map((review, index) => <li key={review.id} className={styles.card} style={{ animationDelay: `${Math.min(index, 4) * 50}ms` }}>
        <article>
          <div className={styles.cardHead}>
            <span className={styles.avatar} aria-hidden="true">{review.name.charAt(0).toUpperCase()}</span>
            <div className={styles.who}>
              <span className={styles.name}>{review.name}</span>
              <span className={styles.meta}><ReviewStars rating={review.rating} size={16} />{review.verified && <span className={styles.verified}><BadgeCheck aria-hidden="true" strokeWidth={1.75} />Verified Buyer</span>}</span>
            </div>
            {review.createdAt && <time className={styles.date} dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>}
          </div>
          {review.title && <h3 className={styles.cardTitle}>{review.title}</h3>}
          {review.body && <p className={styles.cardBody}>{review.body}</p>}
          {review.photos.length > 0 && <ul className={styles.photos} aria-label="Customer photos">
            {review.photos.map((photo, photoIndex) => <li key={photo.url}>
              <a href={photo.url} target="_blank" rel="noopener noreferrer" aria-label={`Open photo ${photoIndex + 1} from ${review.name}'s review`}>
                {/* Customer photos come from Judge.me/Shopify CDNs, so next/image is not used. */}
                <img src={photo.thumbUrl} alt="" loading="lazy" decoding="async" />
              </a>
            </li>)}
          </ul>}
        </article>
      </li>)}
    </ul>
    {remaining > 0 && <button type="button" className={styles.more} onClick={() => setVisible((count) => count + PAGE_SIZE)}>Show more reviews ({remaining})</button>}
  </div>;
}
