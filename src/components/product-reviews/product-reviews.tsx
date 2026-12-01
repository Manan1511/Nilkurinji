import { Star } from "lucide-react";
import type { ProductReviewData } from "@/lib/judgeme/reviews";
import { ReviewForm } from "./review-form";
import { ReviewList } from "./review-list";
import styles from "./product-reviews.module.css";

// A botanical sprig drawn along a curved stem: paired leaves, then one leaf at the tip.
const STEM = { p0: [4, 40], p1: [32, 39], p2: [62, 33], p3: [98, 16] } as const;
const LEAF = "M0 0C5-7 16-7 24 0C16 7 5 7 0 0Z";

function stemPoint(t: number) {
  const u = 1 - t;
  const mix = (axis: 0 | 1) => u ** 3 * STEM.p0[axis] + 3 * u ** 2 * t * STEM.p1[axis] + 3 * u * t ** 2 * STEM.p2[axis] + t ** 3 * STEM.p3[axis];
  const slope = (axis: 0 | 1) => 3 * u ** 2 * (STEM.p1[axis] - STEM.p0[axis]) + 6 * u * t * (STEM.p2[axis] - STEM.p1[axis]) + 3 * t ** 2 * (STEM.p3[axis] - STEM.p2[axis]);
  return { x: mix(0), y: mix(1), angle: (Math.atan2(slope(1), slope(0)) * 180) / Math.PI };
}

const SPRIG_LEAVES = [
  ...[0.14, 0.36, 0.58, 0.78].flatMap((t, index) => {
    const { x, y, angle } = stemPoint(t);
    const scale = 0.72 + index * 0.1;
    return [-1, 1].map((side) => ({ x, y, angle: angle + side * 42, scale }));
  }),
  (() => { const { x, y, angle } = stemPoint(1); return { x, y, angle, scale: 1.05 }; })(),
].map((leaf) => `translate(${leaf.x.toFixed(1)} ${leaf.y.toFixed(1)}) rotate(${leaf.angle.toFixed(1)}) scale(${leaf.scale.toFixed(2)})`);

function Sprig({ flip = false }: { flip?: boolean }) {
  return <svg className={flip ? `${styles.sprig} ${styles.sprigFlip}` : styles.sprig} viewBox="0 -2 128 56" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={`M${STEM.p0[0]} ${STEM.p0[1]}C${STEM.p1[0]} ${STEM.p1[1]} ${STEM.p2[0]} ${STEM.p2[1]} ${STEM.p3[0]} ${STEM.p3[1]}`} strokeWidth="1.6" />
    {SPRIG_LEAVES.map((transform) => <g key={transform} transform={transform}>
      <path d={LEAF} fill="currentColor" fillOpacity=".28" strokeWidth="1.1" />
      <path d="M2 0H19" strokeWidth=".7" strokeOpacity=".7" />
    </g>)}
  </svg>;
}

export function ProductReviews({ handle, title, data }: { handle: string; title: string; data: ProductReviewData }) {
  return <section id="reviews" className={styles.section} aria-labelledby="reviews-heading">
    <div className={styles.summary}>
      <header className={styles.summaryHead}>
        <Sprig />
        <div>
          <h2 id="reviews-heading" className={styles.heading}>Customer Reviews</h2>
          <p>What our tea lovers are saying</p>
        </div>
        <Sprig flip />
      </header>
      {data.status === "unavailable" ? <p className={styles.note}>Reviews are temporarily unavailable. Please check back soon.</p> : data.summary.total === 0 ? <div className={styles.emptyRow}>
        <div className={styles.empty}>
          <strong>No reviews yet</strong>
          <span>Be the first to share your thoughts on {title}.</span>
        </div>
        {data.canWrite && <ReviewForm handle={handle} title={title} />}
      </div> : <div className={styles.summaryBody}>
        <div className={styles.score}>
          <p className={styles.scoreValue}><strong>{data.summary.average.toFixed(1)}</strong><Star aria-hidden="true" fill="currentColor" strokeWidth={1.5} /></p>
          <span>({data.summary.total} {data.summary.total === 1 ? "review" : "reviews"})</span>
        </div>
        <ul className={styles.breakdown} aria-label="Rating breakdown">
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const count = data.summary.breakdown[star];
            const percent = Math.round((count / data.summary.total) * 100);
            return <li key={star} aria-label={`${star} star: ${count} ${count === 1 ? "review" : "reviews"}`}>
              <span className={styles.starLabel} aria-hidden="true">{star}<Star fill="currentColor" strokeWidth={1.5} /></span>
              <span className={styles.bar} aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
              <span aria-hidden="true">{percent}%</span>
            </li>;
          })}
        </ul>
        {data.canWrite && <div className={styles.action}><ReviewForm handle={handle} title={title} /></div>}
      </div>}
    </div>
    {data.status === "ready" && data.reviews.length > 0 && <ReviewList reviews={data.reviews} />}
  </section>;
}
