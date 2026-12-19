import "dotenv/config";
import { pool } from "@/db/client";
import { seedProfitPages } from "./seed";

async function main() {
  try {
    await seedProfitPages();
    console.info("Profit calculator pages seeded where missing.");
  } catch (error) {
    console.error("Profit calculator page seed failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void main();
