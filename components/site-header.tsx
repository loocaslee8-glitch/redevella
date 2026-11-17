"use client";
import Link from "next/link";
import {useState} from "react";
import {Menu,X,ArrowUpRight} from "lucide-react";
import {useLocale} from "@/components/language-provider";
import {LanguageSelector} from "@/components/language-selector";
export function SiteHeader(){
 const [open,setOpen]=useState(false);const {t}=useLocale();
 const links=[["/services",t("services")],["/pricing",t("Pricing")],["/work",t("work")],["/process",t("process")],["/about",t("about")],["/contact",t("contact")]];
 return <header className="site-header portal-header">
  <div className="portal-header-main">
   <div className="portal-header-inner">
    <Link href="/" className="portal-brand" aria-label="Redevella home"><span className="portal-brand-name">redevella<span>.</span></span><span className="portal-brand-caption">{t("INTERNATIONAL WEBSITE STUDIO")}</span></Link>
    <div className="portal-header-actions"><nav className="desktop-nav" aria-label="Main navigation">{links.map(([href,label])=><Link key={href} href={href}>{label}</Link>)}</nav><Link className="nav-cta" href="/start">{t("Start a project")}<ArrowUpRight size={15} aria-hidden="true"/></Link></div>
    <button className="menu-toggle" type="button" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="mobile-site-navigation" onClick={()=>setOpen(v=>!v)}>{open?<X aria-hidden="true"/>:<Menu aria-hidden="true"/>}</button>
   </div>
  </div>
  <div className="portal-language-bar"><div className="portal-language-inner"><span className="portal-language-label">{t("SELECT LANGUAGE")}</span><LanguageSelector/></div></div>
  {open&&<nav className="mobile-nav" id="mobile-site-navigation" aria-label="Mobile navigation">{links.map(([href,label])=><Link key={href} href={href} onClick={()=>setOpen(false)}>{label}</Link>)}<LanguageSelector/><Link href="/start" onClick={()=>setOpen(false)}>{t("Start a project")}<ArrowUpRight size={15}/></Link></nav>}
 </header>;
}
