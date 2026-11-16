"use client";
import Link from "next/link";
import {useLocale} from "@/components/language-provider";
export function SiteFooter(){
 const {t}=useLocale();
 return <footer className="site-footer"><div className="footer-top"><div><Link href="/" className="wordmark footer-mark">redevella<span className="wordmark-dot">.</span></Link><p className="footer-note">{t("footer")}</p></div><div className="footer-links"><div><span className="eyebrow">{t("explore")}</span><Link href="/services">{t("services")}</Link><Link href="/work">{t("work")}</Link><Link href="/process">{t("process")}</Link><Link href="/about">{t("about")}</Link></div><div><span className="eyebrow">{t("startHere")}</span><Link href="/start">{t("start")}</Link><Link href="/contact">{t("contact")}</Link><Link href="/privacy">{t("privacy")}</Link></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Redevella Studio</span><span>{t("tagline")}</span></div></footer>;
}