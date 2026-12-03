---
name: Locale-specific fonts
description: Keeping Arabic and English font loading correct across hard loads and language switches.
---

Set the document body font directly from the selected locale's `next/font` family, and update it when client navigation changes locale. Do not route locale-specific font selection through `@theme inline` aliases.

**Why:** Tailwind v4 resolved the shared inline theme alias to the Arabic family in English pages, and a language selector alone did not prevent the wrong font from loading.

**How to apply:** When changing locale font setup, verify both direct page loads and soft language switches, then inspect loaded font files for each locale.
