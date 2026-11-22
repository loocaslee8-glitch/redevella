"use client";
import { LocalizedLink as Link } from "@/components/localized-link";
import {useLocale} from "@/components/language-provider";

export default function Privacy() {
  const {t}=useLocale();
  return (
    <div className="page-shell section-shell">
      <div className="page-kicker">INFORMATION / PRIVACY</div>
      <h1 className="page-title">{t("Your information, handled carefully.")}</h1>
      <p className="page-lede">
        {t("This notice explains what happens when you send Redevella a project inquiry through this website.")}
      </p>
      <div className="detail-list">
        <section className="detail-row">
          <span className="eyebrow">01</span>
          <div><h2>{t("Information you provide")}</h2><p>{t("The project form may ask for your name, business and contact details, current website, location, project requirements, and other information you choose to include. Please do not submit passwords, payment information, sensitive personal information, or confidential material you are not authorized to share.")}</p></div>
        </section>
        <section className="detail-row">
          <span className="eyebrow">02</span>
          <div><h2>{t("Why it is used")}</h2><p>{t("Redevella uses the information to review your inquiry, understand the project, and respond to you. Your email address is used as the reply-to address for that conversation.")}</p></div>
        </section>
        <section className="detail-row">
          <span className="eyebrow">03</span>
          <div><h2>{t("How it is sent")}</h2><p>{t("When you submit the form, your brief is sent to Redevella through the Resend email service and delivered to the configured inbox. If Redevella's optional private project workspace is configured, the inquiry details are also stored in its application database for access by authorized administrators. If that storage is not configured, the website does not create an application-database record. Resend, Supabase (when enabled), and email providers process information under their own terms and privacy practices.")}</p></div>
        </section>
        <section className="detail-row">
          <span className="eyebrow">04</span>
          <div><h2>{t("Retention and requests")}</h2><p>{t("Inquiry emails remain in the receiving inbox until they are deleted. If you want to ask about, correct, or request deletion of an inquiry, contact ")}<a href="mailto:loocaslee8@gmail.com">loocaslee8@gmail.com</a>. {t("Copies held by email providers or backups may be subject to their own retention processes.")}</p></div>
        </section>
        <section className="detail-row">
          <span className="eyebrow">05</span>
          <div><h2>{t("Questions")}</h2><p>{t("For questions about this notice or a project inquiry, email ")}<a href="mailto:loocaslee8@gmail.com">loocaslee8@gmail.com</a>{t(" or use the ")}<Link href="/contact">{t("contact page")}</Link>.</p></div>
        </section>
      </div>
      <p className="local-note">{t("This is a basic website privacy notice, not legal advice. Review it for the laws that apply to the countries where Redevella operates before actively collecting leads internationally.")}</p>
    </div>
  );
}
