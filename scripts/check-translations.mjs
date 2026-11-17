import { error, log } from "node:console";
import { readFile } from "node:fs/promises";
import process from "node:process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

async function readSource(relativePath) {
  const path = resolve(root, relativePath);
  const content = await readFile(path, "utf8");
  const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

  if (source.parseDiagnostics.length > 0) {
    throw new Error(`Could not parse ${relativePath}: ${source.parseDiagnostics.length} syntax error(s).`);
  }

  return source;
}

function findInitializer(source, variableName) {
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;

    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === variableName) {
        return declaration.initializer;
      }
    }
  }

  throw new Error(`Could not find ${variableName} in the translation source.`);
}

function unwrapExpression(expression) {
  let current = expression;
  while (current && (ts.isAsExpression(current) || ts.isSatisfiesExpression(current))) {
    current = current.expression;
  }
  return current;
}

function propertyName(name) {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text;
  }
  return undefined;
}

function getSupportedLocales(source) {
  const initializer = unwrapExpression(findInitializer(source, "SUPPORTED_LOCALES"));
  if (!initializer || !ts.isArrayLiteralExpression(initializer)) {
    throw new Error("SUPPORTED_LOCALES must be an array literal.");
  }

  return initializer.elements
    .filter(ts.isStringLiteral)
    .map((element) => element.text);
}

function checkCatalog(source, catalogName, requiredLocales) {
  const initializer = unwrapExpression(findInitializer(source, catalogName));
  if (!initializer || !ts.isObjectLiteralExpression(initializer)) {
    throw new Error(`${catalogName} must be an object literal.`);
  }

  const problems = [];
  let checked = 0;

  for (const entry of initializer.properties) {
    if (!ts.isPropertyAssignment(entry) || !ts.isObjectLiteralExpression(entry.initializer)) continue;

    const messageKey = propertyName(entry.name) ?? "(computed message key)";
    const translations = new Map();

    for (const field of entry.initializer.properties) {
      if (!ts.isPropertyAssignment(field)) continue;
      const locale = propertyName(field.name);
      if (!locale) continue;

      const value = ts.isStringLiteral(field.initializer) || ts.isNoSubstitutionTemplateLiteral(field.initializer)
        ? field.initializer.text.trim()
        : "";

      translations.set(locale, value);
    }

    checked += 1;

    for (const locale of requiredLocales) {
      if (locale === "en") continue;
      if (!translations.has(locale) || !translations.get(locale)) {
        problems.push(`${catalogName}: "${messageKey}" is missing a non-empty ${locale} translation.`);
      }
    }

    for (const locale of translations.keys()) {
      if (!requiredLocales.includes(locale)) {
        problems.push(`${catalogName}: "${messageKey}" uses unsupported locale "${locale}".`);
      }
    }
  }

  return { checked, problems };
}

try {
  const localeSource = await readSource("lib/international.ts");
  const translationSource = await readSource("components/translations.ts");
  const locales = getSupportedLocales(localeSource);
  const results = [
    checkCatalog(translationSource, "messages", locales),
    checkCatalog(translationSource, "formMessages", locales),
  ];
  const checked = results.reduce((total, result) => total + result.checked, 0);
  const problems = results.flatMap((result) => result.problems);

  if (problems.length > 0) {
    error(problems.join("\n"));
    process.exitCode = 1;
  } else {
    log(`Translation coverage passed: ${checked} message entries checked across ${locales.length} configured locales (English is the source language).`);
    log("This check verifies coverage only, not translation quality or legal accuracy.");
  }
} catch (cause) {
  error(cause instanceof Error ? cause.message : "Translation coverage check failed.");
  process.exitCode = 1;
}
