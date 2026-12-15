import type { SocialLink } from "@/lib/shopify/social-links";

export const CATEGORIES = [
  { handle: "tea", label: "Tea", href: "/shop?category=tea" },
  { handle: "tea-bags", label: "Tea Bags", href: "/shop?category=tea-bags" },
  { handle: "rice", label: "Rice", href: "/shop?category=rice" },
  { handle: "snacks", label: "Snacks", href: "/shop?category=snacks" },
  { handle: "other-foods", label: "Other Foods", href: "/shop?category=other-foods" },
] as const;

export const DEFAULT_CATEGORY_HANDLES: string[] = ["tea"];

export const PRIMARY_NAV = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Tea Guide", href: "/tea-guide" },
  { label: "Recipes", href: "/recipes" },
  { label: "Contact", href: "/contact" },
] as const;

export const CONTACT_DETAILS = {
  email: "officialnilkurinji@gmail.com",
  whatsappNumbers: [
    { display: "+91 8360665870", waHref: "https://wa.me/918360665870" },
    { display: "+91 7009480120", waHref: "https://wa.me/917009480120" },
  ],
} as const;

export const DEFAULT_SOCIAL_LINKS: readonly SocialLink[] = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/nilkurinji_premium_?hvrq=bDl0NDN0Z3BmYjVz&utm_source=qr",
  },
  {
    label: "YouTube",
    href: "https://youtube.com/@nilkurinjipremium?si=5ZEi4tbvq_xO9dbC",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/nilkurinji-premium/",
  },
];

export const SITE_NAME = "Nilkurinji";
export const DEFAULT_DESCRIPTION =
  "Discover Nilkurinji Premium teas, thoughtfully crafted for everyday moments. Rare Taste of Nature.";

export function collectionHref(handle: string): string {
  return `/shop?category=${encodeURIComponent(handle)}`;
}
