import assert from "node:assert/strict";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import { generateProposalPdf } from "../lib/proposal-pdf.mjs";

const proposal = {
  projects: { reference: "QA-001", client_name: "Aurélie", company: "Éditions Démo" },
  version: 1, overview: "A reviewable proposal", scope: ["Page design"],
  deliverables: ["A redesigned contact page"], exclusions: [], assumptions: [],
  timeline: "Two weeks.", milestones: ["Review"], total_cents: 39999,
  deposit_percent: 50, revisions: 2, acceptance_terms: "Review and acceptance are separate.",
};

test("produces a readable PDF from a proposal and supports European punctuation", async () => {
  const pdf = await generateProposalPdf({ ...proposal, overview: "L’équipe — édition spéciale" });
  assert.ok(pdf);
  assert.equal((await PDFDocument.load(pdf)).getPageCount(), 1);
});

test("wraps and paginates long proposal content and unbroken words", async () => {
  const pdf = await generateProposalPdf({
    ...proposal, scope: ["long scope clause ".repeat(350) + "X".repeat(300)],
  });
  assert.ok(pdf);
  assert.ok((await PDFDocument.load(pdf)).getPageCount() > 1);
});

test("never silently drops unsupported text from a private proposal", async () => {
  for (const overview of ["مشروع جديد", "网站改版", "Project 🚀"]) {
    assert.equal(await generateProposalPdf({ ...proposal, overview }), null);
  }
});
