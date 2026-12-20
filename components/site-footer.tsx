"use client";
import {LocalizedLink as Link} from "@/components/localized-link";
import {useLocale} from "@/components/language-provider";

export function SiteFooter(){
 const {t}=useLocale();
 return <footer className="site-footer portal-footer">
  <div className="portal-footer-inner">
   <Link href="/" className="portal-footer-brand"><bdi dir="ltr">redevella<span>.</span></bdi></Link>
   <nav aria-label={t("Footer navigation")}><Link href="/services">{t("services")}</Link><Link href="/pricing">{t("Pricing")}</Link><Link href="/work">{t("work")}</Link><Link href="/contact">{t("contact")}</Link><Link href="/privacy">{t("privacy")}</Link></nav>
   <p>© {new Date().getFullYear()} Redevella Studio. {t("All rights reserved.")}</p>
  </div>
 </footer>;
}
