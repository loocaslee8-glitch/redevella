import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const fileUrl = new URL("../app/start/page.tsx", import.meta.url);
const filePath = fileURLToPath(fileUrl);
const sourceText = await readFile(fileUrl, "utf8");
const source = ts.createSourceFile(
  filePath,
  sourceText,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);

assert.equal(
  source.parseDiagnostics.length,
  0,
  "The project intake page must parse before accessibility checks run.",
);

const elements = [];
function visit(node) {
  if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
    const attributes = new Map();
    for (const property of node.attributes.properties) {
      if (!ts.isJsxAttribute(property)) continue;
      attributes.set(
        property.name.getText(source),
        property.initializer?.getText(source) ?? "true",
      );
    }
    elements.push({ tag: node.tagName.getText(source), attributes });
  }
  ts.forEachChild(node, visit);
}
visit(source);

const progress = elements.find(
  ({ tag, attributes }) =>
    tag === "div" && attributes.get("className") === '"progress-track"',
);
assert.ok(progress, "The intake progress track must exist.");
assert.equal(progress.attributes.get("role"), '"progressbar"');
assert.equal(progress.attributes.get("aria-label"), '{t("Project progress")}');
assert.equal(progress.attributes.get("aria-valuemin"), "{1}");
assert.equal(progress.attributes.get("aria-valuemax"), "{8}");
assert.equal(progress.attributes.get("aria-valuenow"), "{step+1}");
const valueText = progress.attributes.get("aria-valuetext") ?? "";
assert.ok(valueText.includes('t("STEP")'), "Progress value text must announce the current step.");
assert.ok(valueText.includes('t("OF")') && valueText.includes("8"), "Progress value text must announce the total step count.");

assert.ok(
  elements.some(({ attributes }) => attributes.get("aria-live") === '"polite"'),
  "The current step heading must announce changes politely.",
);
assert.ok(
  elements.some(
    ({ attributes }) =>
      attributes.get("className") === '"form-error"' &&
      attributes.get("role") === '"alert"',
  ),
  "Submission errors must remain exposed as an alert.",
);

console.log("Intake accessibility checks passed: progress semantics, step announcements, and submission error alerts.");
