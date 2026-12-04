"use client";

export default function ProposalPrintButton() {
  return (
    <button className="button button-outline" type="button" onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}
