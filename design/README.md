# Approved design reference (2026-12-02)

These two files are the APPROVED visual design for bytexiq.com. Implement the site to match them.

- `home-desktop.reference.html` — full home page (desktop, responsive rules in its <style>), with all motion.
- `mobile-menu.reference.html` — mobile header and full-screen burger menu.

They are written in a design-canvas format: `{{name}}` holes, `<sc-if>`, `<sc-for>` and the `class Component extends DCLogic` script are the canvas's template syntax. Treat them as a visual + motion specification and re-implement in the Next.js app with React components. Do NOT copy the template runtime, and do NOT load `support.js`.

Assets:
- `public/brand/bytex-icon.svg` — official BYTEX mark (use this exact file for the logo).
- `public/brand/3d/*.webp` — approved 3D illustrations (hero, custom design, security, ads growth).
