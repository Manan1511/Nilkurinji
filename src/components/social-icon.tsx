import type { SocialLink } from "@/lib/shopify/social-links";

/** Crisp platform icon for WhatsApp links. */
export function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M20.5 11.8a8.5 8.5 0 0 1-12.57 7.46L3.5 20.5l1.28-4.3A8.5 8.5 0 1 1 20.5 11.8Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.4 8.9c.2-.45.42-.46.62-.47h.52c.17 0 .4.06.6.53.2.48.7 1.66.76 1.78.06.13.1.28.02.45-.08.17-.12.28-.24.43-.12.15-.25.33-.36.45-.12.12-.25.25-.1.5.14.25.63 1.03 1.35 1.67.93.83 1.71 1.08 1.96 1.2.25.12.4.1.54-.06.15-.16.63-.73.8-.98.17-.25.33-.21.56-.12.23.08 1.46.69 1.71.82.25.12.42.19.48.29.06.1.06.59-.14 1.16-.2.57-1.18 1.09-1.64 1.16-.42.06-.95.09-1.53-.1-.35-.11-.81-.26-1.39-.51-2.45-1.06-4.05-3.52-4.17-3.68-.12-.17-1-1.32-1-2.52 0-1.2.63-1.79.86-2.04Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Crisp SVG icon matching each supported social platform. */
export function SocialIcon({ label, size = 16 }: { label: SocialLink["label"]; size?: number }) {
  switch (label) {
    case "Instagram":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="17.25" cy="6.75" r="1.15" fill="currentColor" />
        </svg>
      );
    case "YouTube":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <rect x="2.5" y="5" width="19" height="14" rx="4" stroke="currentColor" strokeWidth="1.75" />
          <path d="M10 9.25 15.5 12 10 14.75V9.25Z" fill="currentColor" />
        </svg>
      );
    case "LinkedIn":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <rect x="3" y="3" width="18" height="18" rx="3.5" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="8" cy="8.25" r="1.15" fill="currentColor" />
          <path d="M8 11v5.5M12 16.5V11m0 2.2c0-1.3 1-2.2 2.2-2.2s2.05.85 2.05 2.3v3.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Facebook":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5.5v3.5H8V21h3.5v-7.5H14.5L15 10h-3.5V7.5a1 1 0 0 1 1-1H15V3Z" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Pinterest":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
          <path d="M10.5 18.5 12 12.5m-1.5 1.5c-.6-.8-.8-1.9-.4-3.1.5-1.5 1.9-2.4 3.4-2.1 1.5.3 2.4 1.8 2 3.4-.3 1.4-1.5 2.3-2.8 2.1-.6-.1-1.1-.4-1.4-.9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
