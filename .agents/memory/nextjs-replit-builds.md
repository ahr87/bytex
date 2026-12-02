---
name: Next.js builds in Replit
description: Replit Nix toolchain paths can break Next.js Turbopack compilation.
---

Keep this app's Next.js build and development commands on webpack unless the Replit toolchain changes and Turbopack is retested.

**Why:** Turbopack failed while resolving external Nix and workspace paths during CSS processing; webpack built and served the same app successfully.

**How to apply:** If changing the Next.js compiler or run commands, first verify both production build and the Replit preview in this environment.
