import "dotenv/config";
import { writeFileSync, mkdirSync } from "node:fs";
import { coverage } from "../src/server/services/catalog";
import { db } from "../src/server/repositories/db";

async function main() {
  const report = await coverage();
  mkdirSync("docs", { recursive: true });
  writeFileSync("docs/coverage.json", JSON.stringify(report, null, 2) + "\n");
  console.log("Độ phủ học liệu Kinetopik:", JSON.stringify(report, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
