import { pool } from "@/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const ping = (async () => {
      const client = await pool.connect();
      let transactionOpen = false;
      try {
        await client.query("BEGIN");
        transactionOpen = true;
        await client.query("SET LOCAL statement_timeout = '1000ms'");
        await client.query("SELECT 1");
        await client.query("COMMIT");
        transactionOpen = false;
      } catch (error) {
        if (transactionOpen) await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    })();
    await Promise.race([
      ping,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("Health check timed out")),
          1_000,
        );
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
