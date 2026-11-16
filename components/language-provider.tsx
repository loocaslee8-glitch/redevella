"use client";

import {translate} from "@/components/translations";
import {createContext,useContext,useEffect,useMemo,useState, type ReactNode} from "react";

export const locales = ["en","pt","es","ar","de","fr"] as const;
export type Locale = typeof locales[number];
export const localeNames: Record<Locale,string> = {
  en:"English", pt:"Português", es:"Español", ar:"العربية", de:"Deutsch", fr:"Français"
};

const copy: Record<Locale,Record<string,string>> = {
 en:{services:"Services",work:"Selected work",process:"Our approach",about:"About",start:"Start a project",contact:"Contact",privacy:"Privacy",explore:"Explore",startHere:"Start here",language:"Language",skip:"Skip to content",footer:"A development studio for businesses ready for a more considered web presence.",tagline:"Thoughtful by design. Built for everywhere."},
 pt:{services:"Serviços",work:"Trabalhos selecionados",process:"Como trabalhamos",about:"Sobre",start:"Iniciar um projeto",contact:"Contacto",privacy:"Privacidade",explore:"Explorar",startHere:"Comece aqui",language:"Idioma",skip:"Saltar para o conteúdo",footer:"Um estúdio de desenvolvimento para empresas que procuram uma presença digital mais cuidada.",tagline:"Pensado com cuidado. Criado para todo o mundo."},
 es:{services:"Servicios",work:"Proyectos seleccionados",process:"Cómo trabajamos",about:"Nosotros",start:"Iniciar un proyecto",contact:"Contacto",privacy:"Privacidad",explore:"Explorar",startHere:"Empiece aquí",language:"Idioma",skip:"Ir al contenido",footer:"Un estudio de desarrollo para empresas que buscan una presencia digital más cuidada.",tagline:"Diseñado con intención. Creado para todos."},
 ar:{services:"الخدمات",work:"أعمال مختارة",process:"منهجيتنا",about:"من نحن",start:"ابدأ مشروعًا",contact:"اتصل بنا",privacy:"الخصوصية",explore:"استكشف",startHere:"ابدأ من هنا",language:"اللغة",skip:"انتقل إلى المحتوى",footer:"استوديو تطوير للشركات التي تسعى إلى حضور رقمي أكثر تميزًا.",tagline:"تصميم مدروس. جاهز لكل مكان."},
 de:{services:"Leistungen",work:"Ausgewählte Arbeiten",process:"Unser Ansatz",about:"Über uns",start:"Projekt starten",contact:"Kontakt",privacy:"Datenschutz",explore:"Entdecken",startHere:"Erste Schritte",language:"Sprache",skip:"Zum Inhalt springen",footer:"Ein Entwicklungsstudio für Unternehmen, die einen durchdachteren digitalen Auftritt suchen.",tagline:"Mit Bedacht gestaltet. Überall einsetzbar."},
 fr:{services:"Services",work:"Projets sélectionnés",process:"Notre approche",about:"À propos",start:"Démarrer un projet",contact:"Contact",privacy:"Confidentialité",explore:"Explorer",startHere:"Pour commencer",language:"Langue",skip:"Aller au contenu",footer:"Un studio de développement pour les entreprises qui souhaitent une présence en ligne plus aboutie.",tagline:"Conçu avec soin. Pensé pour le monde entier."}
};

const Context=createContext<{locale:Locale;setLocale:(locale:Locale)=>void;t:(key:string)=>string}>({
 locale:"en",setLocale:()=>{},t:(key)=>copy.en[key]??translate("en",key)
});

export function LanguageProvider({children}:{children:ReactNode}){
 const [locale,setLocaleState]=useState<Locale>("en");
 useEffect(()=>{
   const saved=window.localStorage.getItem("redevella-locale");
   if(saved && locales.includes(saved as Locale)) setLocaleState(saved as Locale);
 },[]);
 useEffect(()=>{
   document.documentElement.lang=locale;
   document.documentElement.dir=locale==="ar"?"rtl":"ltr";
   window.localStorage.setItem("redevella-locale",locale);
 },[locale]);
 const setLocale=(next:Locale)=>setLocaleState(next);
 const value=useMemo(()=>({locale,setLocale,t:(key:string)=>copy[locale][key]??translate(locale,key)}),[locale]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useLocale(){return useContext(Context);}
