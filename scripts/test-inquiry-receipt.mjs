import assert from "node:assert/strict";
import test from "node:test";
import { getInquiryReceipt } from "../lib/inquiry-receipt.mjs";

test("unknown or missing receipt locale falls back to English", () => {
  for (const value of [undefined, null, "it", "toString", "__proto__", {}]) {
    assert.deepEqual(getInquiryReceipt(value), getInquiryReceipt("en"));
  }
});

test("client receives a localized receipt without disclosing the brief", () => {
  const locales = ["en", "pt", "es", "ar", "de", "fr", "zh-Hans"];
  assert.equal(new Set(locales.map(locale => getInquiryReceipt(locale).subject)).size, locales.length);
  for (const locale of locales) {
    const { subject, text } = getInquiryReceipt(locale);
    assert.ok(subject.includes("Redevella"));
    assert.equal(text.split("\n\n").length, 4);
    assert.ok(text.endsWith("Redevella\n"));
    assert.doesNotMatch(text, /https?:\/\//);
  }
  assert.match(getInquiryReceipt("en").text, /follow up by email.+intro call/);
  assert.match(getInquiryReceipt("en").text, /no payment is due/);
  assert.deepEqual(getInquiryReceipt("zh"), getInquiryReceipt("zh-Hans"));
});
