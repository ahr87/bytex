export function register() {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return;
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    // Next compiles this branch separately from the PostgreSQL-backed Node startup.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("./instrumentation.edge").registerEdge();
  }

  // Keep Node-only PostgreSQL modules out of Next's Edge proxy bundle.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("./instrumentation.node").registerNode();
}
