import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { SocialIcon, WhatsAppIcon } from "@/components/social-icon";
import { CATEGORIES, CONTACT_DETAILS, DEFAULT_CATEGORY_HANDLES } from "@/lib/site-config";
import { getStorefrontMode } from "@/lib/shopify/mode";
import type { SocialLink } from "@/lib/shopify/social-links";
import styles from "./site-footer.module.css";

export function MobileContactCard({ homepage = false }: { homepage?: boolean } = {}) {
  const headingId = homepage ? "home-contact-card-heading" : "footer-contact-card-heading";

  return <section className={`${styles.mobileFeature} ${homepage ? styles.homeFeature : ""}`} aria-labelledby={headingId}>
    <span className={styles.mobileFeaturePicture} aria-hidden="true">
      <Image
        className={styles.mobileFeatureImage}
        src="/images/nilkurinji-contact-milk-tea-v3.webp"
        alt=""
        fill
        quality={85}
        sizes="(max-width: 767px) calc(100vw - 40px), min(1180px, calc(100vw - 96px))"
      />
    </span>
    <span className={styles.mobileFeatureScrim} aria-hidden="true" />
    <Image
      className={styles.contactCornerFlora}
      src="/images/botanical/botanical-header-left-refined.webp"
      alt=""
      width={1433}
      height={1098}
      quality={85}
      aria-hidden="true"
    />
    <div className={styles.homeContactCopy}>
      <span className={styles.homeContactOrnament} aria-hidden="true">
        <span className={styles.homeContactRule} />
        <BrandMark className={styles.homeContactMark} />
        <span className={styles.homeContactRule} />
      </span>
      <h2 id={headingId}>We’re Here to <em>Help</em></h2>
      <p>Questions about our teas or need assistance with your order? We’d love to hear from you.</p>
      <Link href="/contact" className={styles.contactCta}>
        <span>Contact Nilkurinji</span>
        <span className={styles.contactCtaIcon} aria-hidden="true">
          <ArrowUpRight size={16} strokeWidth={2} />
        </span>
      </Link>
    </div>
  </section>;
}

export function SiteFooter({ socialLinks = [], enabledCategories = DEFAULT_CATEGORY_HANDLES }: { socialLinks?: SocialLink[]; enabledCategories?: string[] }) {
  const preview = getStorefrontMode().mode === "preview";

  return <footer className={styles.footer}>
    <MobileContactCard />
    <div className={styles.signature}>
      <div className={styles.footerArtwork} aria-hidden="true">
        <Image className={`${styles.botanical} ${styles.botanicalLeft}`} src="/images/footer-botanical-left.svg" alt="" width={144} height={120} />
        <Image className={`${styles.botanical} ${styles.botanicalRight}`} src="/images/footer-botanical-right.svg" alt="" width={144} height={120} />
        <Image
          className={styles.footerFlowers}
          src="/images/botanical/kurinji-branch-cascade.webp"
          alt=""
          width={1097}
          height={1200}
          sizes="(max-width: 767px) 160px, 320px"
        />
      </div>
      <div className={styles.brand}>
        <Link href="/" aria-label="Nilkurinji home" className={styles.logo}>
          <BrandMark />
          <span className={styles.wordmark}>NILKURINJI</span>
          <span className={styles.descriptor}>PREMIUM FOOD &amp; BEVERAGES</span>
        </Link>
        <p className={styles.signoff}>Tea and pantry, for your table.</p>
      </div>
      <div className={styles.contact}>
        <div className={styles.contactHeader}>
          <h2>Get in touch</h2>
          <Link href="/contact" className={styles.contactPageLink}>Contact Nilkurinji <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" /></Link>
        </div>
        <div className={styles.contactChannels}>
          <div>
            <h3>WhatsApp enquiries</h3>
            <div className={styles.whatsappRow}>
              {CONTACT_DETAILS.whatsappNumbers.map(({ display, waHref }) => (
                <a key={display} href={waHref} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${display}`}>
                  <WhatsAppIcon size={17} />
                  <span>{display}</span>
                </a>
              ))}
            </div>
          </div>
          <div>
            <h3>Email</h3>
            <a href={`mailto:${CONTACT_DETAILS.email}`} className={styles.contactMethod}>
              <Mail size={17} strokeWidth={1.5} aria-hidden="true" />
              <span>{CONTACT_DETAILS.email}</span>
            </a>
          </div>
        </div>
        {socialLinks.length > 0 && <div className={styles.socialBlock}>
          <h3>Follow Nilkurinji</h3>
          <nav className={styles.socials} aria-label="Nilkurinji social media">
            {socialLinks.map(({ href, label }) => (
              <a
                href={href}
                key={label}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Nilkurinji on ${label}`}
              >
                <span className={styles.socialIconBadge} aria-hidden="true">
                  <SocialIcon label={label} size={15} />
                </span>
                <span>{label}</span>
              </a>
            ))}
          </nav>
        </div>}
      </div>
    </div>

    <div className={styles.links}>
      <nav aria-label="Shop categories">
        <h2>Shop</h2>
        <ul>
          <li><Link href="/shop">Shop all</Link></li>
          {CATEGORIES.filter((category) => enabledCategories.includes(category.handle)).map((category) => <li key={category.handle}><Link href={category.href}>{category.label}</Link></li>)}
        </ul>
      </nav>
      <nav aria-label="Discover Nilkurinji">
        <h2>Discover</h2>
        <ul>
          <li><Link href="/our-story">Our story</Link></li>
          <li><Link href="/tea-guide">Tea Guide</Link></li>
          <li><Link href="/recipes">Recipes</Link></li>
        </ul>
      </nav>
      <nav aria-label="Help and policies">
        <h2>Help &amp; policies</h2>
        <ul>
          <li><Link href="/contact">Contact</Link></li>
          <li><Link href="/shipping-and-returns">Shipping &amp; returns</Link></li>
          <li><Link href="/pages/privacy-policy">Privacy policy</Link></li>
          <li><Link href="/pages/refund-policy">Refund policy</Link></li>
          <li><Link href="/pages/terms-and-conditions">Terms &amp; conditions</Link></li>
        </ul>
      </nav>
    </div>

    <div className={styles.bottom}>
      <p>© {new Date().getFullYear()} Nilkurinji</p>
      {preview && <p>Design preview. Draft copy, sample prices and concept imagery. Purchases disabled.</p>}
    </div>
  </footer>;
}
