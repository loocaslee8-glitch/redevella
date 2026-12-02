import { readFile } from "node:fs/promises";

const cssFiles = ["app/globals.css", "app/portal.css"];
const physicalProperties = /^(?:left|right|float|clear|margin-(?:left|right)|padding-(?:left|right)|border-(?:left|right)(?:-(?:color|style|width))?)$/i;
const problems = [];

for (const file of cssFiles) {
  const css = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
  const rules = /([^{}]+)\{([^{}]*)\}/g;
  let match;

  while ((match = rules.exec(css)) !== null) {
    const selector = match[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
    const declarations = match[2].split(";");

    for (const declaration of declarations) {
      const separator = declaration.indexOf(":");
      if (separator < 0) continue;

      const property = declaration.slice(0, separator).trim().toLowerCase();
      const value = declaration.slice(separator + 1).trim();

      if (physicalProperties.test(property)) {
        problems.push(`${file}: ${selector} uses physical property "${property}". Prefer a logical CSS property.`);
      }

      if (property === "text-align" && /^(left|right)(?:\s*!important)?$/i.test(value)) {
        const intentionalLtrInputRule =
          file === "app/portal.css" &&
          selector.includes('html[dir="rtl"] input[type="email"]') &&
          selector.includes('input[type="url"]') &&
          selector.includes('input[type="tel"]') &&
          value.toLowerCase() === "left";

        if (!intentionalLtrInputRule) {
          problems.push(`${file}: ${selector} uses physical text alignment "${value}". Prefer start/end.`);
        }
      }
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`RTL CSS check passed: no physical horizontal layout properties in ${cssFiles.join(", ")}. The explicit LTR contact-input rule is allowlisted.`);
}
