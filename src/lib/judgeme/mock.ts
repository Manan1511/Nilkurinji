import type { ProductReview } from "@/lib/judgeme/reviews";

const photo = (file: string) => ({ url: `/images/reviews/${file}`, thumbUrl: `/images/reviews/${file}` });

/** Fixtures for JUDGEME_MODE=mock, keyed by product handle. Never used for live data. */
export const MOCK_REVIEWS: Record<string, ProductReview[]> = {
  "premium-tea": [
    { id: "m-c1", name: "Rituparna B.", rating: 5, title: "Strong colour, lovely aroma", body: "Being a milk tea lover, this was a really good experience. Rich colour and a fine, full taste.", createdAt: "2026-11-14T09:00:00Z", verified: true, photos: [photo("review-01.jpeg")] },
    { id: "m-c2", name: "Preeti Sharma", rating: 5, title: "Everyday cup sorted", body: "Pleasant aroma, refreshing taste and a nice colour. Overall quality is good.", createdAt: "2026-11-02T09:00:00Z", verified: true, photos: [photo("review-03.jpeg")] },
    { id: "m-c3", name: "Deepika C.", rating: 4, title: "", body: "Gave some to my mom and she loved it too.", createdAt: "2026-10-21T09:00:00Z", verified: false, photos: [] },
    { id: "m-c4", name: "Diksha Verma", rating: 5, title: "Rich and refreshing", body: "Nice aroma, a rich colour and a refreshing taste.", createdAt: "2026-10-05T09:00:00Z", verified: true, photos: [] },
    { id: "m-c5", name: "Anil K.", rating: 3, title: "Good, a bit strong for me", body: "Quality is good but I use less leaf than the guide suggests.", createdAt: "2026-09-18T09:00:00Z", verified: false, photos: [] },
  ],
  "rose-tea": [
    { id: "m-r1", name: "Meera S.", rating: 5, title: "Fragrant and soothing", body: "The rose is gentle, not perfumed. I skipped the elaichi as suggested and it was lovely.", createdAt: "2026-11-10T09:00:00Z", verified: true, photos: [photo("review-02.jpeg")] },
    { id: "m-r2", name: "Kavya R.", rating: 4, title: "", body: "Beautiful floral note. Needs very little sugar.", createdAt: "2026-10-12T09:00:00Z", verified: false, photos: [] },
  ],
  "elaichi-tea": [],
};
