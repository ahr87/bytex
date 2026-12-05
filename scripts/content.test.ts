import assert from "node:assert/strict";
import test from "node:test";
import { publicPageMetadata } from "@/lib/seo";
import { formatIqd, westernizeDigits } from "@/components/site/types";

test("price labels use Western digits and the shared Iraqi dinar format", () => {
  assert.equal(formatIqd(99000), "99,000 د.ع");
  assert.equal(formatIqd(59000), "59,000 د.ع");
});

test("content digits are normalized to Western numerals", () => {
  assert.equal(westernizeDigits("٠٩٩٬٠٠٠ / ۱۲۳"), "099٬000 / 123");
});

test("empty SEO descriptions fall back to a localized default", () => {
  const arabic = publicPageMetadata({
    locale: "ar",
    slug: "about",
    title: "عن BYTEX",
    description: "",
  });
  const english = publicPageMetadata({
    locale: "en",
    slug: "about",
    title: "About BYTEX",
    description: "  ",
  });

  assert.equal(arabic.description, "متاجر إلكترونية مخصصة للبائعين في العراق.");
  assert.equal(
    english.description,
    "Custom online stores for sellers in Iraq.",
  );
});
