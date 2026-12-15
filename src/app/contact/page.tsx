import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { SocialIcon, WhatsAppIcon } from "@/components/social-icon";
import { getHomepageContent, getPublishedPage } from "@/lib/shopify/content";
import { getStorefrontMode } from "@/lib/shopify/mode";
import { sanitizeMerchantHtml } from "@/lib/shopify/sanitize";
import { mergeSocialLinks } from "@/lib/shopify/social-links";
import { CONTACT_DETAILS, DEFAULT_SOCIAL_LINKS } from "@/lib/site-config";
import reading from "@/app/reading.module.css";
import styles from "./contact.module.css";

export const metadata: Metadata = { title: "Contact", description: "Contact the Nilkurinji team.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const [result, homeResult, mode] = await Promise.all([
    getPublishedPage("contact"),
    getHomepageContent(),
    Promise.resolve(getStorefrontMode()),
  ]);
  const isPreview = mode.mode === "preview";
  const page = result.source === "unavailable" ? null : result.data;
  const html = page?.body ? sanitizeMerchantHtml(page.body) : "";
  const shopifySocialLinks = homeResult.source === "unavailable" ? [] : homeResult.data.socialLinks;
  const socialLinks = mergeSocialLinks(shopifySocialLinks, DEFAULT_SOCIAL_LINKS);

  return (
    <>
      <header className={reading.heading}>
        <h1>Contact</h1>
        <p>Reach our team directly on WhatsApp, by email, or across our social channels.</p>
      </header>
      <section className={styles.contactSection} aria-label="Direct contact and social channels">
        <div className={styles.cards}>
          <article className={styles.card}>
            <div className={styles.cardHeader}>
              <span className={styles.iconCircle} aria-hidden="true"><WhatsAppIcon size={18} /></span>
              <div>
                <h2>WhatsApp Enquiries</h2>
                <p>Chat directly with our team on WhatsApp.</p>
              </div>
            </div>
            <ul className={styles.linkList}>
              {CONTACT_DETAILS.whatsappNumbers.map(({ display, waHref }) => (
                <li key={display}>
                  <a href={waHref} target="_blank" rel="noopener noreferrer" className={styles.channelLink}>
                    <WhatsAppIcon size={16} />
                    <span>{display}</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </article>

          <article className={styles.card}>
            <div className={styles.cardHeader}>
              <span className={styles.iconCircle} aria-hidden="true"><Mail size={18} /></span>
              <div>
                <h2>Email</h2>
                <p>For product enquiries, orders, and support.</p>
              </div>
            </div>
            <ul className={styles.linkList}>
              <li>
                <a href={`mailto:${CONTACT_DETAILS.email}`} className={styles.channelLink}>
                  <Mail size={16} aria-hidden="true" />
                  <span>{CONTACT_DETAILS.email}</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </article>
        </div>

        <section className={styles.socialCard} aria-labelledby="contact-social-heading">
          <div className={styles.socialCopy}>
            <h2 id="contact-social-heading">Follow Nilkurinji</h2>
            <p>Stay connected with our latest teas, stories, and recipes.</p>
          </div>
          <nav className={styles.socialLinks} aria-label="Nilkurinji social media">
            {socialLinks.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialButton}
                aria-label={`Nilkurinji on ${label}`}
              >
                <span className={styles.socialIcon} aria-hidden="true">
                  <SocialIcon label={label} size={18} />
                </span>
                <span>{label}</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            ))}
          </nav>
        </section>
      </section>

      {result.source === "unavailable" ? (
        <article className={reading.body}>
          <div role="status">
            <p>Contact information is temporarily unavailable.</p>
            <Link href="/shop" className="button button--outline">Browse the shop</Link>
          </div>
        </article>
      ) : html ? (
        <article className={reading.body}>
          <div dangerouslySetInnerHTML={{ __html: html }} />
        </article>
      ) : isPreview ? (
        <article className={reading.body}>
          <p className={styles.previewNote}>Additional merchant page copy can be published from Shopify Admin.</p>
        </article>
      ) : null}
    </>
  );
}
