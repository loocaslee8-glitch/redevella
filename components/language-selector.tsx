"use client";
import {useLocale,locales,localeNames,type Locale} from "@/components/language-provider";
export function LanguageSelector(){
 const {locale,setLocale}=useLocale();
 return <div className="language-control" role="group" aria-label="Choose language">{locales.map(code=><button type="button" key={code} lang={code} dir={code==="ar"?"rtl":"ltr"} className={locale===code?"language-option is-active":"language-option"} aria-pressed={locale===code} onClick={()=>setLocale(code)}>{localeNames[code]}</button>)}</div>;
}
