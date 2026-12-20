"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import { LocalizedLink as Link } from "@/components/localized-link";
import { getCommercialPackage } from "@/lib/commercial";
import {ArrowLeft,ArrowRight,Copy,Download,Check} from "lucide-react";
import {useLocale} from "@/components/language-provider";
import "./start.css";
type Data={company:string;industry:string;country:string;city:string;language:string;website:string;contact:string;email:string;need:string;improvements:string;description:string;audience:string;difference:string;personality:string;brandAssets:string;colors:string;style:string;references:string;pages:string[];features:string[];objective:string;priority:string;notes:string;packageId:string;consent:boolean};
const empty:Data={company:"",industry:"",country:"",city:"",language:"",website:"",contact:"",email:"",need:"",improvements:"",description:"",audience:"",difference:"",personality:"",brandAssets:"",colors:"",style:"",references:"",pages:[],features:[],objective:"",priority:"",notes:"",packageId:"",consent:false};
const titles=["Company","Project","Brand","Design","Features","Goals","Details","Review"];
const pages=["Home","About","Services","Products","Portfolio","Contact","Blog","Booking","FAQ","Testimonials","Other"];
const features=["Contact forms","Booking system","Online payments","E-commerce","Customer accounts","Maps","WhatsApp","Newsletter","CRM integration","Multiple languages","Other"];
function Input({label,value,onChange,placeholder="",type="text",required=false}:{label:string;value:string;onChange:(v:string)=>void;placeholder?:string;type?:string;required?:boolean}){const {t}=useLocale();return <label className="form-field"><span>{t(label)}</span><input type={type} required={required} value={value} onChange={e=>onChange(e.target.value)} placeholder={t(placeholder)}/></label>}
function Textarea({label,value,onChange,placeholder=""}:{label:string;value:string;onChange:(v:string)=>void;placeholder?:string}){const {t}=useLocale();return <label className="form-field"><span>{t(label)}</span><textarea rows={4} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder ? t(placeholder) : undefined}/></label>}
export default function StartProject(){
 const {locale,t}=useLocale();
 const [step,setStep]=useState(0),[data,setData]=useState<Data>(empty),[done,setDone]=useState(false),[copied,setCopied]=useState(false),[sending,setSending]=useState(false),[sendError,setSendError]=useState(""),[fax,setFax]=useState(""),[inquiryStored,setInquiryStored]=useState(false),[notificationAccepted,setNotificationAccepted]=useState(false),[storageWarning,setStorageWarning]=useState(false),[confirmationEmailAccepted,setConfirmationEmailAccepted]=useState(false);
 useEffect(()=>{const packageId=new URLSearchParams(window.location.search).get("package")||"";if(getCommercialPackage(packageId))setData(old=>({...old,packageId}));},[]);
 const selectedPackage=getCommercialPackage(data.packageId);
 const validCompany=Boolean(data.company.trim()&&data.country.trim()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()));
 const stageHeading=useRef<HTMLHeadingElement>(null);
 const shouldFocusStage=useRef(false);
 useEffect(()=>{
  if(shouldFocusStage.current){
   shouldFocusStage.current=false;
   stageHeading.current?.focus();
  }
 },[step]);
 const goToStep=(next:number)=>{
  if(next===step||(next>0&&!validCompany))return;
  shouldFocusStage.current=true;
  setStep(next);
 };
 const successMessage=notificationAccepted
  ? inquiryStored
   ? "Your inquiry was accepted by the email service for delivery to Redevella and saved to its private project workspace."
   : storageWarning
    ? "Your inquiry was accepted by the email service for delivery to Redevella, but it could not be saved to the private project workspace."
    : "Your inquiry was accepted by the email service for delivery to Redevella."
  : "Your inquiry was saved to Redevella's private project workspace. The email notification could not be submitted, but you do not need to submit again.";
 const successTitle=notificationAccepted
  ? inquiryStored ? "Inquiry saved and email queued" : "Email notification queued"
  : "Inquiry saved";
 const set=(key:keyof Data,value:Data[keyof Data])=>setData(old=>({...old,[key]:value}));
 const briefSections=useMemo(()=>[
  {title:"Company overview",items:[
   ["Company",data.company],["Industry",data.industry],["Location",[data.city,data.country].filter(Boolean).join(", ")],["Primary language",data.language],["Current website",data.website],["Contact",data.contact],["Email",data.email]
  ]},
  {title:"Project overview",items:[
   ["Project type",data.need],["What you would like to improve",data.improvements]
  ]},
  {title:"Business and audience",items:[
   ["What the company does",data.description],["Target customers",data.audience],["What makes the business distinct",data.difference]
  ]},
  {title:"Brand and design direction",items:[
   ["Brand personality",data.personality],["Logo and brand assets",data.brandAssets],["Brand colours",data.colors],["Preferred visual style",data.style],["Reference websites",data.references]
  ]},
  {title:"Website scope",items:[
   ["Requested pages",data.pages.join(", ")],["Requested functionality",data.features.join(", ")]
  ]},
  {title:"Objectives and priorities",items:[
   ["Main objective",data.objective],["Highest priority",data.priority]
  ]},
  {title:"Additional context",items:[["Notes",data.notes]]}
 ].map(section=>({...section,items:section.items.filter(([,value])=>value.trim())})).filter(section=>section.items.length>0),[data]);
 const brief=useMemo(()=>[
  "WEBSITE PROJECT BRIEF",
  `Prepared for: ${data.company}`,
  "Prepared from the information shared with Redevella.",
  ...(selectedPackage ? ["Package interest: " + selectedPackage.name + " — " + selectedPackage.priceLabel + " USD"] : []),
  "",
  ...briefSections.flatMap(section=>[t(section.title).toUpperCase(),...section.items.map(([label,value])=>`${t(label)}: ${value}`),""])
 ].join("\n").trim(),[briefSections,data.company,t,selectedPackage]);
 const submitInquiry = async () => {
  if(step!==7||!validCompany||!data.consent||sending)return;
  setSending(true);
  setSendError("");
  try {
   const response = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ company: data.company, email: data.email, contact: data.contact, brief, website: fax, consent: data.consent, packageId: data.packageId, locale }),
   });
   const result = await response.json();
   if (!response.ok) throw new Error(result.error || "We could not send your inquiry.");
   const stored = result.inquiryStored === true;
   const notification = result.notificationAccepted === true;
   if (!stored && !notification) {
    throw new Error(t("We could not confirm that your inquiry was received. Please try again."));
   }
   setInquiryStored(stored);
   setNotificationAccepted(notification);
   setStorageWarning(result.storageWarning === true);
   setConfirmationEmailAccepted(result.confirmationEmailAccepted === true);
   setDone(true);
  } catch (error) {
   setSendError(error instanceof Error ? error.message : "We could not send your inquiry. Please try again.");
  } finally {
   setSending(false);
  }
 };
 const copy=async()=>{try{await navigator.clipboard.writeText(brief);setCopied(true);window.setTimeout(()=>setCopied(false),2200)}catch{alert("Clipboard access is unavailable. You can still use Download Project Brief.")}};
 const download=()=>{const url=URL.createObjectURL(new Blob([brief],{type:"text/markdown;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="website-project-brief.md";a.click();URL.revokeObjectURL(url)};
 const toggle=(key:"pages"|"features",v:string)=>set(key,data[key].includes(v)?data[key].filter(x=>x!==v):[...data[key],v]);
 if(done)return <div className="page-shell section-shell form-page"><div className="success-icon"><Check/></div><div className="page-kicker">{t("PROJECT BRIEF / READY")}</div><h1 className="page-title">{t("A clearer brief starts here.")}</h1><p className="page-lede">{t(successMessage)} {t("You can also keep a copy of the structured brief for your records.")}</p><div className="inquiry-receipt" role="status"><strong>{confirmationEmailAccepted?t("Receipt email submitted"):t(successTitle)}</strong><span>{confirmationEmailAccepted?t("We submitted a receipt email to"):t("No separate customer receipt was submitted. You can keep a copy of your brief.")} {confirmationEmailAccepted&&<bdi>{data.email}</bdi>}</span></div><div className="proposal-next-step"><strong>{t("What happens next")}</strong><p>{t("We will review your brief and follow up with a written proposal covering the scope, timing, and final price. No payment is due from this inquiry.")}</p></div><div className="brief-actions"><button className="button button-dark" onClick={copy}><Copy size={16}/>{copied?t("Copied"):t("Copy Project Brief")}</button><button className="button button-outline" onClick={download}><Download size={16}/>{t("Download Project Brief")}</button></div><details className="brief-preview"><summary>{t("View project brief")}</summary><div className="brief-document"><h2>{t("Website Project Brief")}</h2><p className="brief-document-intro">Prepared for <strong>{data.company}</strong></p><p className="brief-document-note">{t("A summary of the information shared with Redevella.")}</p>{briefSections.map(section=><section key={section.title}><h3>{t(section.title)}</h3><dl>{section.items.map(([label,value])=><div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl></section>)}</div></details><p className="local-note">{t("The brief below is available to copy or download for your records.")}</p><button className="text-link" onClick={()=>{setDone(false);setStep(0)}}>{t("Back to form")}</button></div>;
 return <div className="page-shell section-shell form-page"><div className="page-kicker">{t("START A PROJECT / INITIAL BRIEF")}</div><h1 className="page-title">{t("Let's start with the essentials.")}</h1><p className="page-lede">{t("A few thoughtful questions will help us understand your business and what a better website could do for it.")}</p>{selectedPackage&&<aside className="selected-package-banner" aria-label={t("Selected package")}><div><span>{t("Selected package")}</span><strong>{t(selectedPackage.name)} · <bdi dir="ltr">{selectedPackage.priceLabel} USD</bdi></strong></div><Link href="/pricing">{t("Change package")}</Link></aside>}<div className="form-progress"><div className="progress-label"><span>{t("STEP")} {step+1} {t("OF")} 8</span><span>{t(titles[step])}</span></div><div className="progress-track" role="progressbar" aria-label={t("Project progress")} aria-valuemin={1} aria-valuemax={8} aria-valuenow={step+1} aria-valuetext={`${t("STEP")} ${step+1} ${t("OF")} 8`}><span style={{width:`${(step+1)*12.5}%`}}/></div><div className="step-labels">{titles.map((label,i)=><button key={label} className={step===i?"active":""} disabled={i>0&&!validCompany} onClick={()=>goToStep(i)} aria-label={`${t("Go to step")} ${i+1}: ${t(label)}`} aria-current={step===i?"step":undefined}>{i+1}</button>)}</div></div>
 <section className="form-card" aria-labelledby="current-step-title"><div className="form-card-head" aria-live="polite" aria-atomic="true"><bdi className="eyebrow" dir="ltr">0{step+1} / 08</bdi><h2 id="current-step-title" ref={stageHeading} tabIndex={-1}>{t(["Company information","What do you need?","Company & brand","Design preferences","Website content & features","Business objectives","Final instructions","Review & submit"][step])}</h2><p>{t(["First, a little context about your business.","Tell us what kind of website work you have in mind.","Help us understand what makes your business distinct.","Share the visual direction you have in mind.","Choose the pages and functionality your website needs.","What should the website help your business achieve?","Anything else we should know before getting started?","Review your answers and confirm before sending your inquiry."][step])}</p></div>
 {step===0&&<div className="form-grid"><Input required label="Company name *" value={data.company} onChange={v=>set("company",v)}/><Input label="Industry" value={data.industry} onChange={v=>set("industry",v)}/><Input required label="Country *" value={data.country} onChange={v=>set("country",v)}/><Input label="City / region" value={data.city} onChange={v=>set("city",v)}/><Input label="Primary language" value={data.language} onChange={v=>set("language",v)}/><Input label="Current website" value={data.website} onChange={v=>set("website",v)} type="url" placeholder="https://"/><Input label="Contact person's name" value={data.contact} onChange={v=>set("contact",v)}/><Input required label="Business email *" value={data.email} onChange={v=>set("email",v)} type="email"/></div>}
 {step===1&&<div className="form-stack"><div className="choice-list">{["Complete redesign of an existing website","A completely new website","Improvements to an existing website","A landing page","An online store","A booking or appointment website","Other"].map(v=><button type="button" key={v} className={data.need===v?"choice selected":"choice"} aria-pressed={data.need===v} onClick={()=>set("need",v)}>{t(v)}<span>{data.need===v?"✓":"+"}</span></button>)}</div><Textarea label="What would you most like to improve?" value={data.improvements} onChange={v=>set("improvements",v)}/></div>}
 {step===2&&<div className="form-stack"><Textarea label="What does your company do?" value={data.description} onChange={v=>set("description",v)}/><Textarea label="Who are your customers?" value={data.audience} onChange={v=>set("audience",v)}/><Textarea label="What makes your business different?" value={data.difference} onChange={v=>set("difference",v)}/><Input label="Brand personality" value={data.personality} onChange={v=>set("personality",v)} placeholder="Warm, precise, premium, approachable…"/><Input label="Logo / brand assets (links or notes)" value={data.brandAssets} onChange={v=>set("brandAssets",v)}/><Input label="Established brand colours" value={data.colors} onChange={v=>set("colors",v)}/></div>}
 {step===3&&<div className="form-stack"><Input label="Preferred visual style" value={data.style} onChange={v=>set("style",v)} placeholder="Minimal, modern, traditional, luxury, creative…"/><Textarea label="Reference websites" value={data.references} onChange={v=>set("references",v)} placeholder="Paste URLs and tell us what you like about them."/></div>}
 {step===4&&<div className="form-stack"><div className="option-group"><span className="form-label">{t("Pages needed")}</span><div className="option-grid">{pages.map(v=><button type="button" key={v} className={data.pages.includes(v)?"option selected":"option"} aria-pressed={data.pages.includes(v)} onClick={()=>toggle("pages",v)}>{t(v)}</button>)}</div></div><div className="option-group"><span className="form-label">{t("Required functionality")}</span><div className="option-grid">{features.map(v=><button type="button" key={v} className={data.features.includes(v)?"option selected":"option"} aria-pressed={data.features.includes(v)} onClick={()=>toggle("features",v)}>{t(v)}</button>)}</div></div></div>}
 {step===5&&<div className="form-stack"><div className="choice-list">{["Generate more inquiries","Increase bookings","Increase sales","Improve credibility","Explain services more clearly","Improve mobile usability","Reach international customers","Modernize the brand","Other"].map(v=><button type="button" key={v} className={data.objective===v?"choice selected":"choice"} aria-pressed={data.objective===v} onClick={()=>set("objective",v)}>{t(v)}<span>{data.objective===v?"✓":"+"}</span></button>)}</div><Input label="Most important priority" value={data.priority} onChange={v=>set("priority",v)} placeholder="If we get one thing right, what should it be?"/></div>}
 {step===6&&<Textarea label="Final instructions" value={data.notes} onChange={v=>set("notes",v)} placeholder="What must be included or avoided? Any restrictions, competitors, expectations, or special requirements?"/>}
 {step===7&&<div className="review-summary">{[["Company",data.company+" · "+data.country],["Contact email",data.email],["Package",selectedPackage?selectedPackage.name+" — "+selectedPackage.priceLabel+" USD":""],["Project",data.need],["Website",data.website],["Pages",data.pages.join(", ")],["Features",data.features.join(", ")],["Objective",data.objective]].map(([k,v])=><div className="review-item" key={k}><span>{t(k)}</span><strong>{v||t("Not provided")}</strong></div>)}<label className="consent"><input type="checkbox" checked={data.consent} onChange={e=>set("consent",e.target.checked)}/><span>{t("I agree to send these project details and my contact information to Redevella at the email address provided. I confirm I am authorized to share the information included here.")}</span></label><p className="local-note">{t("Your project details are sent through the configured delivery service. If the private project workspace is configured, a copy may also be stored there. Please do not include passwords, payment details, or other sensitive personal information.")}</p></div>}
 <div className="honeypot" aria-hidden="true"><label>Leave this field empty<input type="text" name="website" value={fax} onChange={e=>setFax(e.target.value)} tabIndex={-1} autoComplete="off"/></label></div>{sendError&&<p className="form-error" role="alert">{sendError}</p>}<div className="form-controls">{step>0?<button className="button button-outline" onClick={()=>goToStep(step-1)}><ArrowLeft size={15}/>{t("Back")}</button>:<span/>}{step<7?<button className="button button-dark" disabled={step===0&&!validCompany} onClick={()=>goToStep(step+1)}>{t("Continue")} <ArrowRight size={15}/></button>:<button className="button button-dark" disabled={!validCompany||!data.consent||sending} onClick={submitInquiry}>{sending ? t("Sending…") : t("Send project inquiry")} <ArrowRight size={15}/></button>}</div></section></div>;
}

