export type SocialLink = {
  label: "Instagram" | "Facebook" | "YouTube" | "Pinterest" | "LinkedIn";
  href: string;
};

const SOCIAL_HOSTS: Record<SocialLink["label"], string[]> = {
  Instagram: ["instagram.com", "www.instagram.com"],
  Facebook: ["facebook.com", "www.facebook.com"],
  YouTube: ["youtube.com", "www.youtube.com", "youtu.be"],
  Pinterest: ["pinterest.com", "www.pinterest.com"],
  LinkedIn: ["linkedin.com", "www.linkedin.com"],
};

export function getSocialLinks(fields: Record<string, string>): SocialLink[] {
  return (Object.entries(SOCIAL_HOSTS) as [SocialLink["label"], string[]][]).flatMap(([label, allowedHosts]) => {
    const key = `${label.toLowerCase()}_url`;
    const value = fields[key]?.trim();
    if (!value) return [];
    try {
      const url = new URL(value);
      const safe = url.protocol === "https:" && allowedHosts.includes(url.hostname.toLowerCase()) && !url.username && !url.password;
      return safe ? [{ label, href: url.toString() }] : [];
    } catch {
      return [];
    }
  });
}

/** Merge Shopify-configured social URLs with approved brand defaults, preferring Shopify overrides per platform. */
export function mergeSocialLinks(shopifyLinks: SocialLink[], defaults: readonly SocialLink[]): SocialLink[] {
  const byLabel = new Map<SocialLink["label"], SocialLink>();
  for (const link of defaults) byLabel.set(link.label, link);
  for (const link of shopifyLinks) byLabel.set(link.label, link);
  return Array.from(byLabel.values());
}
