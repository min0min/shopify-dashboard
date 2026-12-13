// Applies the fixed-cost migrations to the live Turso database.
// The URL and token are typed at the prompt, so they never end up in a file or a command line.
//
// Usage: node scripts/update-live-db.mjs
import { createClient } from "@libsql/client/web";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const migration = (name) =>
  readFileSync(new URL(`../prisma/migrations/${name}/migration.sql`, import.meta.url), "utf-8");

const prompt = createInterface({ input: process.stdin, output: process.stdout });
const url = (await prompt.question("Turso URL (libsql://...): ")).trim();
const authToken = (await prompt.question("Turso 토큰: ")).trim();
prompt.close();

const client = createClient({ url, authToken });
const count = async (table) => (await client.execute(`SELECT COUNT(*) AS n FROM "${table}"`)).rows[0].n;

const has = async (table) =>
  (await client.execute({ sql: "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", args: [table] })).rows
    .length > 0;
const before = [await count("Shop"), await count("RevenueEntry"), await count("FixedCostItem")];
// one transaction each: either everything in a step is applied or nothing is
const run = (name) => client.executeMultiple(`BEGIN;\n${migration(name)}\nCOMMIT;`);
if (!(await has("CommonCost"))) await run("20261213125943_common_costs");
await run("20261213140000_service_costs"); // only adds rows that are not there yet
if (!(await has("GskAssignment"))) await run("20261213150000_gsk_per_shop");
const after = [await count("Shop"), await count("RevenueEntry"), await count("FixedCostItem")];
console.log(`적용 완료. 샵/매출기록/샵 구독료 (전): ${before.join("/")}  (후): ${after.join("/")}`);
console.log(`공통 비용과 서비스 비용 항목: ${await count("CommonCost")}개`);
client.close();
