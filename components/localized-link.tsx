"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useLocale } from "@/components/language-provider";
import { getLocalizedPath, isLocalizedPublicPath } from "@/lib/international";

type LocalizedLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

function localizeHref(href: string, locale: ReturnType<typeof useLocale>["locale"]) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;

  const url = new URL(href, "https://redevella.invalid");
  if (!isLocalizedPublicPath(url.pathname)) return href;

  return `${getLocalizedPath(locale, url.pathname)}${url.search}${url.hash}`;
}

export function LocalizedLink({ href, ...props }: LocalizedLinkProps) {
  const { locale } = useLocale();
  return <Link {...props} href={localizeHref(href, locale)} />;
}
