"use client";
import {useLocale,locales,localeNames} from "@/components/language-provider";
import {getTextDirection} from "@/lib/international";
export function LanguageSelector(){
 const {locale,setLocale,t}=useLocale();
 return <div className="language-control" role="group" aria-label={t("language")}>{locales.map(code=><button type="button" key={code} lang={code} dir={getTextDirection(code)} className={locale===code?"language-option is-active":"language-option"} aria-pressed={locale===code} onClick={()=>setLocale(code)}>{localeNames[code]}</button>)}</div>;
}
