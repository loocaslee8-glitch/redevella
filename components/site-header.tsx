"use client";
import {useRef,useState} from "react";
import {usePathname} from "next/navigation";
import {Menu,X,ArrowUpRight} from "lucide-react";
import {LocalizedLink as Link} from "@/components/localized-link";
import {useLocale} from "@/components/language-provider";
import {LanguageSelector} from "@/components/language-selector";
import {isLocalizedPublicPath,stripLocalePrefix} from "@/lib/international";

export function SiteHeader(){
 const [openFor,setOpenFor]=useState<string|null>(null);
 const menuToggle=useRef<HTMLButtonElement>(null);
 const {t}=useLocale();
 const pathname=usePathname()??"/";
 const open=openFor===pathname;
 const closeMenu=()=>setOpenFor(null);
 const currentPath=stripLocalePrefix(pathname);
 const showLanguageSelector=isLocalizedPublicPath(currentPath);
 const links=[
  ["/services",t("services")],
  ["/pricing",t("Pricing")],
  ["/work",t("work")],
  ["/process",t("process")],
  ["/about",t("about")],
  ["/contact",t("contact")]
 ];
 return <header className="site-header portal-header" onKeyDown={event=>{
  if(open&&event.key==="Escape"){
   event.preventDefault();
   closeMenu();
   menuToggle.current?.focus();
  }
 }}>
  <div className="portal-header-main">
   <div className="portal-header-inner">
    <Link href="/" className="portal-brand" aria-label={t("Redevella home")}><bdi className="portal-brand-name" dir="ltr">redevella<span>.</span></bdi><span className="portal-brand-caption">{t("INTERNATIONAL WEBSITE STUDIO")}</span></Link>
    <div className="portal-header-actions"><nav className="desktop-nav" aria-label={t("Main navigation")}>{links.map(([href,label])=><Link aria-current={currentPath===href?"page":undefined} key={href} href={href}>{label}</Link>)}</nav><Link className="nav-cta" href="/start">{t("Start a project")}<ArrowUpRight size={15} aria-hidden="true"/></Link></div>
    <button ref={menuToggle} className="menu-toggle" type="button" aria-label={open?t("Close menu"):t("Open menu")} aria-expanded={open} aria-controls="mobile-site-navigation" onClick={()=>setOpenFor(open?null:pathname)}>{open?<X aria-hidden="true"/>:<Menu aria-hidden="true"/>}</button>
   </div>
  </div>
  <nav className="mobile-nav" hidden={!open} id="mobile-site-navigation" aria-label={t("Mobile navigation")}>{links.map(([href,label])=><Link aria-current={currentPath===href?"page":undefined} key={href} href={href} onClick={closeMenu}>{label}</Link>)}<Link href="/start" onClick={closeMenu}>{t("Start a project")}<ArrowUpRight size={15} aria-hidden="true"/></Link></nav>
  {showLanguageSelector&&<div className="portal-language-bar"><div className="portal-language-inner"><span className="portal-language-label">{t("SELECT LANGUAGE")}</span><LanguageSelector/></div></div>}
 </header>;
}
