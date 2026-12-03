"use client";
import { LocalizedLink as Link } from "@/components/localized-link";
import {ArrowRight,BookOpen,ClipboardList,Globe2,PanelsTopLeft} from "lucide-react";
import {useLocale} from "@/components/language-provider";

export default function Home(){
 const {t}=useLocale();
 const cards=[
  {number:"01",icon:BookOpen,title:t("Explore our services"),description:t("Understand what your website needs and how we can help."),action:t("View services"),href:"/services"},
  {number:"02",icon:ClipboardList,title:t("Start a project"),description:t("Share a few details and receive a clear project brief."),action:t("Start your inquiry"),href:"/start",featured:true},
  {number:"03",icon:PanelsTopLeft,title:t("View selected work"),description:t("Explore fictional redesigns and the decisions behind them."),action:t("Explore our work"),href:"/work"}
 ];
 return <div className="portal-home">
  <section className="portal-welcome">
   <div className="portal-welcome-inner">
    <div className="portal-eyebrow"><Globe2 aria-hidden="true" size={15}/>{t("INTERNATIONAL WEBSITE STUDIO")}</div>
    <h1>{t("A better website begins with a clear next step.")}</h1>
    <p>{t("We help businesses create, improve, and manage clear, effective websites for customers around the world.")}</p>
   </div>
  </section>
  <section className="portal-actions section-shell" aria-label={t("CHOOSE A STARTING POINT")}>
   <div className="portal-section-heading"><span>{t("HOW CAN WE HELP?")}</span><span>{t("CHOOSE A STARTING POINT")}</span></div>
   <div className="portal-card-grid">
    {cards.map(({number,icon:Icon,title,description,action,href,featured})=><article className={`portal-card ${featured?"portal-card-featured":""}`} key={number}>
      <div className="portal-card-top"><span className="portal-card-icon"><Icon aria-hidden="true" size={25} strokeWidth={1.7}/></span><span className="portal-card-number">{number}</span></div>
      <h2>{title}</h2><p>{description}</p>
      <Link href={href} className="portal-card-action">{action}<ArrowRight aria-hidden="true" size={16}/></Link>
    </article>)}
   </div>
  </section>
  <section className="portal-process">
   <div className="section-shell portal-process-inner">
    <div><span className="portal-small-label">{t("A STRAIGHTFORWARD PROCESS")}</span><h2>{t("Clear from the first conversation to launch.")}</h2></div>
    <Link href="/process" className="portal-secondary-link">{t("See how we work")}<ArrowRight aria-hidden="true" size={16}/></Link>
   </div>
  </section>
  <section className="portal-bottom section-shell">
   <div><span className="portal-small-label">{t("INDEPENDENT. INTERNATIONAL. PRACTICAL.")}</span><p>{t("Thoughtful website development for businesses ready to move forward.")}</p></div>
   <Link href="/contact" className="portal-secondary-link">{t("Contact Redevella")}<ArrowRight aria-hidden="true" size={16}/></Link>
  </section>
 </div>;
}
