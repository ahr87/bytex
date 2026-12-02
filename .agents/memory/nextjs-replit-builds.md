---
name: Next.js builds in Replit
description: Build and preview quirks for this app's Next.js toolchain.
---

Keep this app's Next.js build and development commands on webpack unless the Replit toolchain changes and Turbopack is retested. After running a production build, remove the shared `.next` output before starting the development workflow.

**Why:** Turbopack failed while resolving external Nix and workspace paths during CSS processing; webpack built and served the same app successfully. Serving dev after a production build also produced intermittent manifest parse errors from the shared output directory.

**How to apply:** If changing the Next.js compiler or run commands, verify both production build and Replit preview. Clear `.next` between build and dev runs rather than serving from output written by the other mode.
