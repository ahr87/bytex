---
name: Chrome extension hydration attributes
description: Identifies browser-injected attributes that caused hydration warnings in the BYTEX preview.
---

The preview's hydration diff showed injected attributes: `__gcrremoteframetoken` on `html`, `data-__gcrweb-annotatedpagecontent-processed` and Grammarly attributes `data-new-gr-c-s-check-loaded` / `data-gr-ext-installed` on `body`, plus `__gcruniqueid` on form controls. An extension-free Chromium run rendered the same routes without hydration warnings.

**Why:** These attributes are added before React hydrates, so changing the site's locale, direction, or form markup would not fix the browser-side injection.

**How to apply:** When the preview reports a generic hydration attribute mismatch, inspect the full attribute diff and reproduce in a clean browser profile before editing app code. Leave the app unchanged when the mismatch is extension-injected.
