import { error, log } from "node:console";
import { readdir, readFile } from "node:fs/promises";
import process from "node:process";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import * as ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDirectories = ["app", "components"];

async function collectTsx(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectTsx(path));
    } else if (entry.isFile() && entry.name.endsWith(".tsx")) {
      files.push(path);
    }
  }

  return files;
}

function countMainLandmarks(source, fileName) {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (file.parseDiagnostics.length > 0) {
    throw new Error(`Could not parse ${fileName}: ${file.parseDiagnostics.length} syntax error(s).`);
  }

  const locations = [];
  function visit(node) {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
        ts.isIdentifier(node.tagName) && node.tagName.text === "main") {
      const position = file.getLineAndCharacterOfPosition(node.getStart(file));
      locations.push(position.line + 1);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return locations;
}

try {
  const files = (await Promise.all(sourceDirectories.map((directory) => collectTsx(resolve(root, directory))))).flat();
  const problems = [];
  let rootMainCount = 0;

  for (const path of files) {
    const relativePath = relative(root, path).split(sep).join("/");
    const source = await readFile(path, "utf8");
    const locations = countMainLandmarks(source, relativePath);

    if (relativePath === "app/layout.tsx") {
      rootMainCount = locations.length;
      if (rootMainCount !== 1) {
        problems.push(`app/layout.tsx must define exactly one main landmark; found ${rootMainCount}.`);
      }
    } else {
      for (const line of locations) {
        problems.push(`${relativePath}:${line} defines a nested main landmark. Use a section or div inside the root main landmark.`);
      }
    }
  }

  if (rootMainCount === 0) {
    problems.push("The application root layout is missing its main landmark.");
  }

  if (problems.length > 0) {
    error(problems.join("\n"));
    process.exitCode = 1;
  } else {
    log(`Page landmark check passed: one root main landmark and no nested main elements across ${files.length} TSX files.`);
  }
} catch (cause) {
  error(cause instanceof Error ? cause.message : "Page landmark check failed.");
  process.exitCode = 1;
}
