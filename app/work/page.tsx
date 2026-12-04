"use client";

import { ArrowUpRight, Coffee, Scissors, Wrench } from "lucide-react";
import { LocalizedLink as Link } from "@/components/localized-link";
import { useLocale } from "@/components/language-provider";
import { formatCurrency } from "@/lib/international";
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
  {
    id: "salon",
    icon: Scissors,
    name: "Neighborhood hair salon",
    before: "Appointment lengths, prices, and booking are on separate pages.",
    after: "One phone-friendly page puts three appointment lengths, sample prices in CAD, and the booking next step together.",
    navigation: "Services and prices",
    headline: "How much time do you need?",
    action: "Choose a time",
    appointments: [
      { label: "Quick trim · 30 minutes", samplePrice: 35 },
      { label: "Standard cut · 45 minutes", samplePrice: 55 },
      { label: "Cut and style · 60 minutes", samplePrice: 75 },
    ],
  },
] as const;

export default function Work() {
  const { locale, t } = useLocale();
  return (
    <div className="page-shell section-shell">
      <div className="page-kicker">{t("WORK / DEMO REDESIGNS")}</div>
      <h1 className="page-title">{t("Website redesign concepts")}</h1>
      <p className="page-lede">{t("These independent demos use fictional businesses. They are not client projects and do not report measured results.")}</p>
      <div className="work-demo-grid">
        {concepts.map((concept) => {
          const { id, icon: Icon, name, before, after, navigation, headline, action } = concept;
          return (
            <article className="work-demo" key={id}>
              <div className={`work-demo-preview work-demo-preview-${id}`} aria-hidden={!("appointments" in concept)}>
                <div className="work-demo-window">
                  <div className="work-demo-toolbar"><span>{t(name)}</span><span>{t(navigation)}</span></div>
                  <div className="work-demo-masthead">
                    <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
                    <strong>{t(headline)}</strong>
                    {"appointments" in concept && (
                      <div className="work-demo-appointments">
                        {concept.appointments.map(({ label, samplePrice }) => (
                          <div key={label}><small>{t(label)}</small><bdi>{formatCurrency(samplePrice, "CAD", locale)}</bdi></div>
                        ))}
                      </div>
                    )}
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
          );
        })}
      </div>
      <Link className="work-demo-link" href="/start">
        {t("Start a conversation")} <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}
