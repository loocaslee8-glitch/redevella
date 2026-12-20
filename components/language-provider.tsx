"use client";

import {translate} from "@/components/translations";
import {createContext,useCallback,useContext,useEffect,useMemo,useState, type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {
  DEFAULT_LOCALE,
  LOCALE_NAMES,
  SUPPORTED_LOCALES,
  getTextDirection,
  getLocalizedPath,
  isLocalizedPublicPath,
  stripLocalePrefix,
  type SupportedLocale,
} from "@/lib/international";

export const locales = SUPPORTED_LOCALES;
export type Locale = SupportedLocale;
export const localeNames = LOCALE_NAMES;

const copy: Record<Locale,Record<string,string>> = {
 en:{services:"Services",work:"Selected work",process:"Our approach",about:"About",start:"Start a project",contact:"Contact",privacy:"Privacy",explore:"Explore",startHere:"Start here",language:"Language",skip:"Skip to content",footer:"A development studio for businesses ready for a more considered web presence.",tagline:"Thoughtful by design. Built for everywhere.","INTERNATIONAL WEBSITE STUDIO":"INTERNATIONAL WEBSITE STUDIO","SELECT LANGUAGE":"SELECT LANGUAGE","HOW CAN WE HELP?":"HOW CAN WE HELP?","CHOOSE A STARTING POINT":"CHOOSE A STARTING POINT","A STRAIGHTFORWARD PROCESS":"A STRAIGHTFORWARD PROCESS","INDEPENDENT. INTERNATIONAL. PRACTICAL.":"INDEPENDENT. INTERNATIONAL. PRACTICAL.","All rights reserved.":"All rights reserved.","Explore our services":"Explore our services","Understand what your website needs and how we can help.":"Understand what your website needs and how we can help.","View services":"View services","Share a few details and receive a clear project brief.":"Share a few details and receive a clear project brief.","Start your inquiry":"Start your inquiry","View selected work":"View selected work","See our approach to thoughtful website development.":"See our approach to thoughtful website development.","Explore our work":"Explore our work","A better website begins with a clear next step.":"A better website begins with a clear next step.","We help businesses create, improve, and manage clear, effective websites for customers around the world.":"We help businesses create, improve, and manage clear, effective websites for customers around the world.","Clear from the first conversation to launch.":"Clear from the first conversation to launch.","See how we work":"See how we work","Thoughtful website development for businesses ready to move forward.":"Thoughtful website development for businesses ready to move forward.","Contact Redevella":"Contact Redevella"},
 pt:{services:"Serviços",work:"Trabalhos selecionados",process:"Como trabalhamos",about:"Sobre",start:"Iniciar um projeto",contact:"Contacto",privacy:"Privacidade",explore:"Explorar",startHere:"Comece aqui",language:"Idioma",skip:"Saltar para o conteúdo",footer:"Um estúdio de desenvolvimento para empresas que procuram uma presença digital mais cuidada.",tagline:"Pensado com cuidado. Criado para todo o mundo.","INTERNATIONAL WEBSITE STUDIO":"ESTÚDIO INTERNACIONAL DE WEBSITES","SELECT LANGUAGE":"SELECIONAR IDIOMA","HOW CAN WE HELP?":"COMO PODEMOS AJUDAR?","CHOOSE A STARTING POINT":"ESCOLHA POR ONDE COMEÇAR","A STRAIGHTFORWARD PROCESS":"UM PROCESSO SIMPLES","INDEPENDENT. INTERNATIONAL. PRACTICAL.":"INDEPENDENTE. INTERNACIONAL. PRÁTICO.","All rights reserved.":"Todos os direitos reservados.","Explore our services":"Conheça os nossos serviços","Understand what your website needs and how we can help.":"Perceba o que o seu website precisa e como podemos ajudar.","View services":"Ver serviços","Share a few details and receive a clear project brief.":"Partilhe alguns detalhes e receba um briefing claro do projeto.","Start your inquiry":"Iniciar pedido","View selected work":"Ver trabalhos selecionados","See our approach to thoughtful website development.":"Conheça a nossa abordagem ao desenvolvimento de websites.","Explore our work":"Ver trabalhos","A better website begins with a clear next step.":"Um website melhor começa com um próximo passo claro.","We help businesses create, improve, and manage clear, effective websites for customers around the world.":"Ajudamos empresas a criar, melhorar e gerir websites claros e eficazes para clientes em todo o mundo.","Clear from the first conversation to launch.":"Clareza desde a primeira conversa até ao lançamento.","See how we work":"Veja como trabalhamos","Thoughtful website development for businesses ready to move forward.":"Desenvolvimento cuidado de websites para empresas prontas a avançar.","Contact Redevella":"Contactar a Redevella"},
 es:{services:"Servicios",work:"Proyectos seleccionados",process:"Cómo trabajamos",about:"Nosotros",start:"Iniciar un proyecto",contact:"Contacto",privacy:"Privacidad",explore:"Explorar",startHere:"Empiece aquí",language:"Idioma",skip:"Ir al contenido",footer:"Un estudio de desarrollo para empresas que buscan una presencia digital más cuidada.",tagline:"Diseñado con intención. Creado para todos.","INTERNATIONAL WEBSITE STUDIO":"ESTUDIO INTERNACIONAL DE DESARROLLO WEB","SELECT LANGUAGE":"SELECCIONAR IDIOMA","HOW CAN WE HELP?":"¿CÓMO PODEMOS AYUDAR?","CHOOSE A STARTING POINT":"ELIGE POR DÓNDE EMPEZAR","A STRAIGHTFORWARD PROCESS":"UN PROCESO SENCILLO","INDEPENDENT. INTERNATIONAL. PRACTICAL.":"INDEPENDIENTE. INTERNACIONAL. PRÁCTICO.","All rights reserved.":"Todos los derechos reservados.","Explore our services":"Explora nuestros servicios","Understand what your website needs and how we can help.":"Descubre qué necesita tu sitio web y cómo podemos ayudarte.","View services":"Ver servicios","Share a few details and receive a clear project brief.":"Comparte algunos detalles y recibe un resumen claro del proyecto.","Start your inquiry":"Iniciar consulta","View selected work":"Ver trabajos seleccionados","See our approach to thoughtful website development.":"Conoce nuestro enfoque para el desarrollo web.","Explore our work":"Explorar trabajos","A better website begins with a clear next step.":"Un mejor sitio web comienza con un siguiente paso claro.","We help businesses create, improve, and manage clear, effective websites for customers around the world.":"Ayudamos a empresas a crear, mejorar y gestionar sitios web claros y eficaces para clientes de todo el mundo.","Clear from the first conversation to launch.":"Claridad desde la primera conversación hasta el lanzamiento.","See how we work":"Conoce cómo trabajamos","Thoughtful website development for businesses ready to move forward.":"Desarrollo web cuidadoso para empresas listas para avanzar.","Contact Redevella":"Contactar con Redevella"},
 ar:{services:"الخدمات",work:"أعمال مختارة",process:"منهجيتنا",about:"من نحن",start:"ابدأ مشروعًا",contact:"اتصل بنا",privacy:"الخصوصية",explore:"استكشف",startHere:"ابدأ من هنا",language:"اللغة",skip:"انتقل إلى المحتوى",footer:"استوديو تطوير للشركات التي تسعى إلى حضور رقمي أكثر تميزًا.",tagline:"تصميم مدروس. جاهز لكل مكان.","INTERNATIONAL WEBSITE STUDIO":"استوديو دولي لتطوير المواقع","SELECT LANGUAGE":"اختر اللغة","HOW CAN WE HELP?":"كيف يمكننا مساعدتك؟","CHOOSE A STARTING POINT":"اختر نقطة البداية","A STRAIGHTFORWARD PROCESS":"عملية واضحة وبسيطة","INDEPENDENT. INTERNATIONAL. PRACTICAL.":"مستقل. دولي. عملي.","All rights reserved.":"جميع الحقوق محفوظة.","Explore our services":"استكشف خدماتنا","Understand what your website needs and how we can help.":"اكتشف ما يحتاجه موقعك وكيف يمكننا المساعدة.","View services":"عرض الخدمات","Share a few details and receive a clear project brief.":"شارك بعض التفاصيل واحصل على موجز واضح للمشروع.","Start your inquiry":"ابدأ استفسارك","View selected work":"شاهد نماذج من أعمالنا","See our approach to thoughtful website development.":"تعرّف على نهجنا في تطوير المواقع بعناية.","Explore our work":"استكشف أعمالنا","A better website begins with a clear next step.":"يبدأ الموقع الأفضل بخطوة تالية واضحة.","We help businesses create, improve, and manage clear, effective websites for customers around the world.":"نساعد الشركات على إنشاء مواقع واضحة وفعالة وتحسينها وإدارتها للعملاء حول العالم.","Clear from the first conversation to launch.":"وضوح من المحادثة الأولى حتى الإطلاق.","See how we work":"تعرّف على طريقة عملنا","Thoughtful website development for businesses ready to move forward.":"تطوير مواقع مدروس للشركات المستعدة للتقدم.","Contact Redevella":"تواصل مع Redevella"},
 de:{services:"Leistungen",work:"Ausgewählte Arbeiten",process:"Unser Ansatz",about:"Über uns",start:"Projekt starten",contact:"Kontakt",privacy:"Datenschutz",explore:"Entdecken",startHere:"Erste Schritte",language:"Sprache",skip:"Zum Inhalt springen",footer:"Ein Entwicklungsstudio für Unternehmen, die einen durchdachteren digitalen Auftritt suchen.",tagline:"Mit Bedacht gestaltet. Überall einsetzbar.","INTERNATIONAL WEBSITE STUDIO":"INTERNATIONALES WEBSTUDIO","SELECT LANGUAGE":"SPRACHE WÄHLEN","HOW CAN WE HELP?":"WIE KÖNNEN WIR HELFEN?","CHOOSE A STARTING POINT":"WÄHLEN SIE EINEN EINSTIEG","A STRAIGHTFORWARD PROCESS":"EIN KLARER PROZESS","INDEPENDENT. INTERNATIONAL. PRACTICAL.":"UNABHÄNGIG. INTERNATIONAL. PRAXISNAH.","All rights reserved.":"Alle Rechte vorbehalten.","Explore our services":"Unsere Leistungen entdecken","Understand what your website needs and how we can help.":"Erfahren Sie, was Ihre Website braucht und wie wir helfen können.","View services":"Leistungen ansehen","Share a few details and receive a clear project brief.":"Teilen Sie einige Details und erhalten Sie ein klares Projektbriefing.","Start your inquiry":"Anfrage starten","View selected work":"Ausgewählte Arbeiten ansehen","See our approach to thoughtful website development.":"Lernen Sie unseren Ansatz für durchdachte Webentwicklung kennen.","Explore our work":"Arbeiten ansehen","A better website begins with a clear next step.":"Eine bessere Website beginnt mit einem klaren nächsten Schritt.","We help businesses create, improve, and manage clear, effective websites for customers around the world.":"Wir helfen Unternehmen, klare und wirkungsvolle Websites für Kunden weltweit zu erstellen, zu verbessern und zu betreuen.","Clear from the first conversation to launch.":"Klarheit vom ersten Gespräch bis zum Start.","See how we work":"So arbeiten wir","Thoughtful website development for businesses ready to move forward.":"Durchdachte Webentwicklung für Unternehmen, die weiterkommen möchten.","Contact Redevella":"Redevella kontaktieren"},
 fr:{services:"Services",work:"Projets sélectionnés",process:"Notre approche",about:"À propos",start:"Démarrer un projet",contact:"Contact",privacy:"Confidentialité",explore:"Explorer",startHere:"Pour commencer",language:"Langue",skip:"Aller au contenu",footer:"Un studio de développement pour les entreprises qui souhaitent une présence en ligne plus aboutie.",tagline:"Conçu avec soin. Pensé pour le monde entier.","INTERNATIONAL WEBSITE STUDIO":"STUDIO WEB INTERNATIONAL","SELECT LANGUAGE":"CHOISIR LA LANGUE","HOW CAN WE HELP?":"COMMENT POUVONS-NOUS VOUS AIDER ?","CHOOSE A STARTING POINT":"CHOISISSEZ PAR OÙ COMMENCER","A STRAIGHTFORWARD PROCESS":"UN PROCESSUS SIMPLE","INDEPENDENT. INTERNATIONAL. PRACTICAL.":"INDÉPENDANT. INTERNATIONAL. PRATIQUE.","All rights reserved.":"Tous droits réservés.","Explore our services":"Découvrir nos services","Understand what your website needs and how we can help.":"Découvrez les besoins de votre site et comment nous pouvons vous aider.","View services":"Voir les services","Share a few details and receive a clear project brief.":"Partagez quelques détails et recevez un brief de projet clair.","Start your inquiry":"Démarrer votre demande","View selected work":"Voir nos réalisations","See our approach to thoughtful website development.":"Découvrez notre approche du développement web réfléchi.","Explore our work":"Découvrir nos réalisations","A better website begins with a clear next step.":"Un meilleur site commence par une prochaine étape claire.","We help businesses create, improve, and manage clear, effective websites for customers around the world.":"Nous aidons les entreprises à créer, améliorer et gérer des sites clairs et efficaces pour des clients partout dans le monde.","Clear from the first conversation to launch.":"De la clarté du premier échange jusqu’au lancement.","See how we work":"Découvrez notre méthode","Thoughtful website development for businesses ready to move forward.":"Un développement web réfléchi pour les entreprises prêtes à avancer.","Contact Redevella":"Contacter Redevella"},
 "zh-Hans":{"services":"服务","work":"设计作品","process":"工作方式","about":"关于","start":"启动项目","contact":"联系","privacy":"隐私","explore":"浏览","startHere":"从这里开始","language":"语言","skip":"跳转到正文","footer":"为希望提升网络形象的企业提供网站开发的工作室。","tagline":"用心设计，面向全球。","INTERNATIONAL WEBSITE STUDIO":"国际网站工作室","SELECT LANGUAGE":"选择语言","HOW CAN WE HELP?":"我们能为您做什么？","CHOOSE A STARTING POINT":"选择一个起点","A STRAIGHTFORWARD PROCESS":"简单明晰的流程","INDEPENDENT. INTERNATIONAL. PRACTICAL.":"独立、国际化、务实。","All rights reserved.":"保留所有权利。","Explore our services":"了解我们的服务","Understand what your website needs and how we can help.":"了解您的网站需要什么，以及我们如何提供帮助。","View services":"查看服务","Share a few details and receive a clear project brief.":"提供几项信息，即可生成清晰的项目简报。","Start your inquiry":"启动咨询","View selected work":"查看设计作品","See our approach to thoughtful website development.":"了解我们的网站开发方法。","Explore our work":"浏览作品","A better website begins with a clear next step.":"从一个清晰的下一步开始，打造更好的网站。","We help businesses create, improve, and manage clear, effective websites for customers around the world.":"我们帮助企业为全球客户开发、改进和维护清晰、实用的网站。","Clear from the first conversation to launch.":"从首次沟通到上线，流程始终清晰。","See how we work":"了解工作方式","Thoughtful website development for businesses ready to move forward.":"为准备迈出下一步的企业用心打造网站。","Contact Redevella":"联系 Redevella"}
};

const Context=createContext<{locale:Locale;setLocale:(locale:Locale)=>void;t:(key:string)=>string}>({
 locale:DEFAULT_LOCALE,setLocale:()=>{},t:(key)=>copy[DEFAULT_LOCALE][key]??translate(DEFAULT_LOCALE,key)
});

export function LanguageProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    setLocaleState(initialLocale);
  }, [initialLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (typeof window === "undefined" || next === locale) return;

    const currentPath = stripLocalePrefix(window.location.pathname);
    if (!isLocalizedPublicPath(currentPath)) return;

    setLocaleState(next);
    const localizedPath = getLocalizedPath(next, currentPath);
    router.push(`${localizedPath}${window.location.search}${window.location.hash}`);
  }, [locale, router]);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: (key: string) => copy[locale][key] ?? translate(locale, key),
    }),
    [locale, setLocale],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLocale() {
  return useContext(Context);
}
