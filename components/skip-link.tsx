"use client";

import { useLocale } from "@/components/language-provider";

export function SkipLink() {
  const { t } = useLocale();

  return (
    <a className="skip-link" href="#main-content">
      {t("skip")}
    </a>
  );
}
