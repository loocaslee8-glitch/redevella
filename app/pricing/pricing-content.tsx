"use client";

import { LocalizedLink as Link } from "@/components/localized-link";
import { ArrowRight, Check } from "lucide-react";
import { useLocale } from "@/components/language-provider";
import { COMMERCIAL_PACKAGES } from "@/lib/commercial";

export default function PricingContent() {
  const { t } = useLocale();

  return (
    <div className="pricing-page">
      <section className="pricing-hero">
        <div className="pricing-shell">
          <p className="pricing-eyebrow">{t("CLEAR STARTING POINTS")}</p>
          <h1>{t("Website packages with a clear scope.")}</h1>
          <p>{t("Choose a starting point, then tell us what your business needs. We will confirm the final scope in a written proposal before any work or payment begins.")}</p>
        </div>
      </section>
      <section className="pricing-shell pricing-section" aria-label={t("Website packages")}>
        <div className="pricing-grid">
          {COMMERCIAL_PACKAGES.map((item, index) => (
            <article className={index === 1 ? "pricing-card pricing-card-featured" : "pricing-card"} key={item.id}>
              <div className="pricing-card-top">
                <span className="pricing-plan">{t(item.name)}</span>
                {index === 1 && <span className="pricing-popular">{t("POPULAR STARTING POINT")}</span>}
              </div>
              <p className="pricing-summary">{t(item.summary)}</p>
              <p className="pricing-price"><strong>{item.priceLabel}</strong><span>{t("USD · fixed-scope package")}</span></p>
              <h2>{t("Starting scope")}</h2>
              <ul>{item.scope.map((detail) => <li key={detail}><Check size={16} aria-hidden="true"/><span>{t(detail)}</span></li>)}</ul>
              <p className="pricing-note">{t("Final scope, delivery timing, and any additions are confirmed in your proposal.")}</p>
              <Link className="pricing-cta" href={`/start?package=${item.id}`}>{t("Ask about this package")}<ArrowRight size={16} aria-hidden="true"/></Link>
            </article>
          ))}
        </div>
        <div className="pricing-footnote">
          <h2>{t("Need a different scope?")}</h2>
          <p>{t("Share your goals and requirements in the project inquiry. We can review them and outline a tailored proposal.")}</p>
          <Link href="/start">{t("Start a project inquiry")}<ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </section>
    </div>
  );
}
