import assert from "node:assert/strict";
import test from "node:test";
import { publicPageMetadata } from "@/lib/seo";
import { formatIqd, westernizeDigits } from "@/components/site/types";
import {
  positioningReplacements,
  replacePositioningCopy,
  repositionSection,
} from "@/lib/content/positioning-copy";
import {
  addCartLine,
  cartTotal,
  validateCheckout,
} from "@/components/demo/shared/commerce";
import { chestRange, sizeForChest } from "@/components/demo/fashion/data";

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

test("store-designs copy replaces shipped strings and keeps admin edits", () => {
  const content = repositionSection("hero", "ar", {
    badgeText: "متاجر إلكترونية بتصميم خاص، لا قوالب",
    subline: "نص عدّله المدير",
    secondaryCta: { text: "استعرض الباقات", href: "#pricing" },
  });
  assert.deepEqual(content, {
    badgeText: "اختر نموذجك، ونخصصه لهويتك",
    subline: "نص عدّله المدير",
    secondaryCta: { text: "شاهد النماذج", href: "/work" },
  });
  assert.equal(
    repositionSection("portfolio", "en", { tryLabel: "Edited" }).tryLabel,
    "Edited",
  );
});

test("store-designs copy is stable when applied twice", () => {
  const values = Object.values(positioningReplacements);
  assert.deepEqual(replacePositioningCopy(values), values);
});

test("the perfume demo checkout accepts Iraqi mobiles and explains errors", () => {
  const valid = {
    name: "سارة",
    phone: "٠٧٧٠ ٠٠٠ ٠٠٠٠",
    governorate: "بغداد",
    address: "الكرادة",
  };
  assert.deepEqual(validateCheckout(valid), {});
  assert.deepEqual(
    Object.keys(
      validateCheckout({
        name: "",
        phone: "123",
        governorate: "",
        address: "",
      }),
    ),
    ["name", "phone", "governorate", "address"],
  );
});

test("the fashion size finder covers its whole range", () => {
  assert.equal(sizeForChest(chestRange.min), "S");
  assert.equal(sizeForChest(47), "S");
  assert.equal(sizeForChest(48), "M");
  assert.equal(sizeForChest(57), "L");
  assert.equal(sizeForChest(chestRange.max), "XL");
});

test("adding the same item twice raises its quantity", () => {
  const line = {
    key: "tee-navy-M",
    title: "تيشيرت",
    detail: "M",
    price: 18000,
    image: "",
    field: "",
  };
  const lines = addCartLine(addCartLine([], line), line);
  assert.equal(lines.length, 1);
  assert.equal(cartTotal(lines), 36000);
});
