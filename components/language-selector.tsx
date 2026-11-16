"use client";
import {useLocale,locales,localeNames,type Locale} from "@/components/language-provider";
export function LanguageSelector(){
 const {locale,setLocale,t}=useLocale();
 return <label className="language-control"><span>{t("language")}</span><select aria-label={t("language")} value={locale} onChange={e=>setLocale(e.target.value as Locale)}>{locales.map(code=><option key={code} value={code}>{localeNames[code]}</option>)}</select></label>;
}
