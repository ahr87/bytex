import { pool } from "@/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      pool.query({ text: "SELECT 1", query_timeout: 1_000 }),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Health check timed out")), 1_000);
        timeout.unref();
      }),
    ]);
    return Response.json(
      { ok: true, db: "ok" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("Health check database ping failed.");
    return Response.json(
      { ok: false, db: "error" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
