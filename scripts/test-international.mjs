import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

// Exercise the real TypeScript locale helpers without adding a test framework.
const source = await readFile(new URL("../lib/international.ts", import.meta.url), "utf8");
const { outputText, diagnostics = [] } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ES2022,
    target: ts.ScriptTarget.ES2022,
  },
  reportDiagnostics: true,
});
const syntaxErrors = diagnostics.filter(
  (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
);
assert.equal(
  syntaxErrors.length,
  0,
  "The internationalization module must transpile without syntax errors.",
);

const moduleUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const international = await import(moduleUrl);
const {
  DEFAULT_LOCALE,
  LOCALE_NAMES,
  PUBLIC_LOCALE_PATHS,
  SEO_READY_LOCALES,
  SUPPORTED_LOCALES,
  formatCurrency,
  formatDate,
  formatNumber,
  getLocalizedPath,
  getTextDirection,
  isLocalizedPublicPath,
  isSeoReadyLocale,
  isSupportedLocale,
  stripLocalePrefix,
} = international;

test("the supported locale registry is complete and internally consistent", () => {
  assert.equal(DEFAULT_LOCALE, "en");
  assert.deepEqual(SUPPORTED_LOCALES, ["en", "pt", "es", "ar", "de", "fr", "zh-Hans"]);
  assert.deepEqual(
    Object.keys(LOCALE_NAMES).sort(),
    [...SUPPORTED_LOCALES].sort(),
  );
  assert.equal(new Set(SUPPORTED_LOCALES).size, SUPPORTED_LOCALES.length);
  assert.equal(isSupportedLocale("fr"), true);
  assert.equal(isSupportedLocale("zh-Hans"), true);
  assert.equal(getLocalizedPath("zh-Hans", "/pricing"), "/zh-Hans/pricing");
  assert.equal(getTextDirection("zh-Hans"), "ltr");
  assert.equal(isSeoReadyLocale("zh-Hans"), false);
  assert.equal(isSupportedLocale("xx"), false);
});

test("SEO-ready locales are a validated subset and include the default locale", () => {
  assert.ok(SEO_READY_LOCALES.length > 0);
  assert.ok(SEO_READY_LOCALES.includes(DEFAULT_LOCALE));
  assert.equal(new Set(SEO_READY_LOCALES).size, SEO_READY_LOCALES.length);

  for (const locale of SUPPORTED_LOCALES) {
    assert.equal(isSeoReadyLocale(locale), SEO_READY_LOCALES.includes(locale));
  }
  for (const locale of SEO_READY_LOCALES) {
    assert.equal(isSupportedLocale(locale), true);
  }
});

test("public locale routes have one canonical route registry", () => {
  assert.deepEqual(PUBLIC_LOCALE_PATHS, [
    "/",
    "/services",
    "/pricing",
    "/work",
    "/process",
    "/about",
    "/contact",
    "/start",
    "/privacy",
  ]);
  assert.equal(new Set(PUBLIC_LOCALE_PATHS).size, PUBLIC_LOCALE_PATHS.length);
});

test("every public route round-trips through every supported locale", () => {
  for (const locale of SUPPORTED_LOCALES) {
    for (const route of PUBLIC_LOCALE_PATHS) {
      const localizedPath = getLocalizedPath(locale, route);
      assert.equal(stripLocalePrefix(localizedPath), route);
      assert.equal(isLocalizedPublicPath(localizedPath), true);
    }
  }
});

test("localized paths normalize trailing slashes and existing locale prefixes", () => {
  assert.equal(stripLocalePrefix("/ar/services/"), "/services");
  assert.equal(stripLocalePrefix("/ar/"), "/");
  assert.equal(stripLocalePrefix("/services/"), "/services");
  assert.equal(stripLocalePrefix("/services"), "/services");
  assert.equal(getLocalizedPath("fr", "/pt/services"), "/fr/services");
  assert.equal(getLocalizedPath("de", "/"), "/de");
});

test("private, API, unknown, and unsupported-locale paths stay outside public routing", () => {
  for (const path of [
    "/admin",
    "/admin/login",
    "/api/contact",
    "/proposal/example-token",
    "/xx/services",
    "/fr/admin",
    "/ar/api/contact",
    "/not-a-public-route",
  ]) {
    assert.equal(isLocalizedPublicPath(path), false, path);
  }
});

test("right-to-left direction is detected by language subtag", () => {
  for (const locale of ["ar", "ar-SA", "fa", "he-IL", "ur-PK"]) {
    assert.equal(getTextDirection(locale), "rtl", locale);
  }
  for (const locale of ["en", "pt-BR", "es", "de-DE", "fr-CA"]) {
    assert.equal(getTextDirection(locale), "ltr", locale);
  }
});

test("number, currency, and date helpers pass the selected locale to Intl", () => {
  const amount = 1234.56;
  const date = new Date("2026-11-20T12:00:00.000Z");

  for (const locale of SUPPORTED_LOCALES) {
    assert.equal(
      formatNumber(amount, locale, { maximumFractionDigits: 1 }),
      new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(amount),
    );
    assert.equal(
      formatCurrency(amount, "USD", locale),
      new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(amount),
    );
    assert.equal(
      formatDate(date, locale, { dateStyle: "medium", timeZone: "UTC" }),
      new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date),
    );
  }
});
