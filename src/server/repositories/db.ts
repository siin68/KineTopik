import { PrismaClient, Prisma } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalDb = globalThis as typeof globalThis & {
  inetopikDb?: PrismaClient;
  inetopikModels?: string;
};

if (process.env.NODE_ENV === "development") {
  const models = Object.keys(Prisma.ModelName).join(",");
  if (globalDb.inetopikModels !== models) {
    const old = globalDb.inetopikDb;
    globalDb.inetopikDb = undefined;
    globalDb.inetopikModels = models;
    if (old) void old.$disconnect();
  }
}

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;

export const db = (globalDb.inetopikDb ??= new PrismaClient({
  adapter: new PrismaPg({
    connectionString,
    max: 8,
    connectionTimeoutMillis: 10000,
  }),
}));

export type Tx = Prisma.TransactionClient;

export const json = (input: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(input));

export async function lock(tx: Tx, scope: string) {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended(${scope}, 0))`;
}
