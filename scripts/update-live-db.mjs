// Applies the common-costs migration to the live Turso database.
// The URL and token are typed at the prompt, so they never end up in a file or a command line.
//
// Usage: node scripts/update-live-db.mjs
import { createClient } from "@libsql/client/web";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const MIGRATION = new URL("../prisma/migrations/20261213125943_common_costs/migration.sql", import.meta.url);

const prompt = createInterface({ input: process.stdin, output: process.stdout });
const url = (await prompt.question("Turso URL (libsql://...): ")).trim();
const authToken = (await prompt.question("Turso 토큰: ")).trim();
prompt.close();

const client = createClient({ url, authToken });
const count = async (table) => (await client.execute(`SELECT COUNT(*) AS n FROM "${table}"`)).rows[0].n;

const done = await client.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='CommonCost'");
if (done.rows.length > 0) {
  console.log("이미 적용되어 있어요. 바꾼 것은 없어요.");
} else {
  const before = [await count("Shop"), await count("RevenueEntry"), await count("FixedCostItem")];
  // one transaction: either everything is applied or nothing is
  await client.executeMultiple(`BEGIN;\n${readFileSync(MIGRATION, "utf-8")}\nCOMMIT;`);
  const after = [await count("Shop"), await count("RevenueEntry"), await count("FixedCostItem")];
  console.log(`적용 완료. 샵/매출기록/샵 구독료 (전): ${before.join("/")}  (후): ${after.join("/")}`);
  console.log(`공통 비용 항목: ${await count("CommonCost")}개`);
}
client.close();
