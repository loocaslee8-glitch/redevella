import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const pageSize = [612, 792];
const margin = 54;
const lineWidth = pageSize[0] - 2 * margin;

function wrapText(text, font, size) {
  const lines = [];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/u)) {
      const joined = line ? line + " " + word : word;
      if (font.widthOfTextAtSize(joined, size) <= lineWidth) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const character of word) {
        if (font.widthOfTextAtSize(line + character, size) > lineWidth) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    }
    lines.push(line);
  }
  return lines;
}

function rowsFor(p) {
  const money = (cents) => "$" + (cents / 100).toFixed(2) + " USD";
  const deposit = Math.round(p.total_cents * p.deposit_percent / 100);
  const rows = [];
  function heading(text) { rows.push({ text, heavy: true }); }
  function body(text) { rows.push({ text, heavy: false }); }
  heading("REDEVELLA · PROJECT PROPOSAL");
  body("Reference " + p.projects.reference + " · Version " + p.version);
  body("Prepared for " + p.projects.client_name + " — " + p.projects.company);
  heading(p.overview);
  for (const [label, items] of [
    ["Scope", p.scope],
    ["Deliverables", p.deliverables],
    ["Exclusions", p.exclusions],
    ["Assumptions", p.assumptions],
  ]) {
    heading(label);
    for (const item of items) body("- " + item);
  }
  heading("Estimated timeline");
  body(p.timeline);
  if (Array.isArray(p.milestones) && p.milestones.length) {
    heading("Milestones");
    for (const item of p.milestones) body("- " + item);
  }
  heading("Total: " + money(p.total_cents));
  body("Deposit (" + p.deposit_percent + "%): " + money(deposit));
  body("Remaining balance before handover: " + money(p.total_cents - deposit));
  body("Revision rounds: " + p.revisions);
  heading("Acceptance terms");
  body(p.acceptance_terms);
  return rows;
}

export async function generateProposalPdf(proposal) {
  const document = await PDFDocument.create();
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const supported = new Set(regular.getCharacterSet());
  const boldSupported = new Set(bold.getCharacterSet());
  const rows = rowsFor(proposal).map(row => ({ ...row, text: row.text.normalize("NFC") }));
  // Never replace or silently omit text from a proposal with unsupported characters.
  if (rows.some(({ text, heavy }) => [...text].some(character =>
    !/\s/u.test(character) && !(heavy ? boldSupported : supported).has(character.codePointAt(0)),
  ))) return null;
  let page = document.addPage(pageSize);
  let y = 740;
  for (const { text, heavy } of rows) {
    const font = heavy ? bold : regular;
    const size = heavy ? 14 : 10;
    for (const line of wrapText(text, font, size)) {
      if (y < 54) {
        page = document.addPage(pageSize);
        y = 740;
      }
      if (line) {
        page.drawText(line, {
          x: margin,
          y,
          font,
          size,
          color: heavy ? rgb(0.1, 0.28, 0.42) : rgb(0.2, 0.28, 0.36),
        });
      }
      y -= heavy ? 20 : 16;
    }
    if (heavy) y -= 5;
  }
  return document.save();
}
