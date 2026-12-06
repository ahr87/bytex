import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    ".next-admin-e2e/**",
    ".next-phase5-build/**",
    "node_modules/**",
    "drizzle/**",
    ".local/**",
    "attached_assets/**",
  ]),
]);

export default eslintConfig;
