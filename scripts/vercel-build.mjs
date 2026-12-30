import { execSync } from "node:child_process";

function run(cmd) {
  console.log(`[vercel-build] $ ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

const dbUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "";

run("pnpm exec prisma generate");

if (dbUrl && !/127\.0\.0\.1|localhost/i.test(dbUrl)) {
  run("pnpm exec prisma migrate deploy");
  run("pnpm exec tsx prisma/seed.ts");
} else if (process.env.VERCEL) {
  console.warn(
    "[vercel-build] Chưa phát hiện DATABASE_URL production — bỏ qua migrate/seed trong bước build này. Hãy gắn Neon/Prisma Postgres trong Vercel Storage rồi Redeploy.",
  );
}

run("pnpm exec next build");
