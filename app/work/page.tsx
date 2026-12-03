"use client";

import { ArrowUpRight, Coffee, Wrench } from "lucide-react";
import { LocalizedLink as Link } from "@/components/localized-link";
import { useLocale } from "@/components/language-provider";
import "./work.css";

const concepts = [
  {
    id: "bakery",
    icon: Coffee,
    name: "Neighborhood bakery",
    before: "Hours and ordering details are buried in separate pages.",
    after: "A mobile-first menu, current hours, and a clear pickup action.",
    navigation: "Menu",
    headline: "Fresh from the oven.",
    action: "Plan a pickup",
  },
  {
    id: "workshop",
    icon: Wrench,
    name: "Bicycle repair workshop",
    before: "A long list of repairs gives no clear way to choose or book.",
    after: "A short service guide and a prominent way to request a repair.",
    navigation: "Repairs",
    headline: "Ready for your next ride?",
    action: "Find a service",
  },
] as const;

export default function Work() {
  const { t } = useLocale();
  return (
    <div className="page-shell section-shell">
      <div className="page-kicker">{t("WORK / DEMO REDESIGNS")}</div>
      <h1 className="page-title">{t("Website redesign concepts")}</h1>
      <p className="page-lede">{t("These independent demos use fictional businesses. They are not client projects and do not report measured results.")}</p>
      <div className="work-demo-grid">
        {concepts.map(({ id, icon: Icon, name, before, after, navigation, headline, action }) => (
          <article className="work-demo" key={id}>
            <div className={`work-demo-preview work-demo-preview-${id}`} aria-hidden="true">
              <div className="work-demo-window">
                <div className="work-demo-toolbar"><span>{t(name)}</span><span>{t(navigation)}</span></div>
                <div className="work-demo-masthead">
                  <Icon size={24} strokeWidth={1.7} />
                  <strong>{t(headline)}</strong>
                  <span>{t(action)}</span>
                </div>
              </div>
            </div>
            <div className="work-demo-body">
              <span className="work-demo-label">{t("Fictional redesign demo")}</span>
              <h2>{t(name)}</h2>
              <dl>
                <div><dt>{t("Before")}</dt><dd>{t(before)}</dd></div>
                <div><dt>{t("Redesign")}</dt><dd>{t(after)}</dd></div>
              </dl>
            </div>
          </article>
        ))}
      </div>
      <Link className="work-demo-link" href="/start">
        {t("Start a conversation")} <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}
