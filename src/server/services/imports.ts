import { z } from "zod";
import { parse } from "csv-parse/sync";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { db, json, lock, type Tx } from "@/server/repositories/db";
import { check, digest, permit, type Actor } from "./security";
import { analyzePronunciation } from "@/lib/korean/phonology";
import { extractUniqueJamo } from "@/lib/korean/hangul";
import { searchableRoman, vietnamese } from "@/lib/normalization";
import { ALLOWED_LICENSES } from "@/lib/validation";

export { ALLOWED_LICENSES };

export const sourceInput = z.object({
  url: z.string().url().refine((u) => u.startsWith("https://"), "Cần nguồn HTTPS."),
  revision: z.string().trim().min(1).max(80),
  license: z.enum(ALLOWED_LICENSES),
  attribution: z.string().trim().min(3).max(400),
  reviewer: z.string().trim().max(120).optional(),
});

export const rowSchema = z.object({
  hangul: z.string().trim().min(1).max(60),
  hanja: z.string().trim().max(40).optional().default(""),
  sinoVi: z.string().trim().max(120).optional().default(""),
  pronunciation: z.string().trim().max(80).optional(),
  romanization: z.string().trim().max(120).optional(),
  meaningVi: z.string().trim().min(1).max(300),
  pos: z.string().trim().min(1).max(60).default("Danh từ"),
  tag: z.string().trim().min(1).max(40).default("topik"),
  level: z.string().trim().max(16).optional(),
  irregular: z.string().trim().max(24).optional(),
  usageNote: z.string().trim().max(500).optional(),
});

export type ImportRecord = z.infer<typeof rowSchema>;

export async function addWord(
  tx: Tx,
  rec: ImportRecord,
  sourceId: string,
  batchId?: string,
  reviewStatus: "DRAFT" | "PUBLISHED" = "DRAFT",
) {
  const analysis = analyzePronunciation(rec.hangul);
  const pronunciation = rec.pronunciation?.trim() || analysis.pronounced;
  const romanization = rec.romanization?.trim() || analysis.romanization;
  const jamos = extractUniqueJamo(rec.hangul);

  const existingWord = await tx.word.findUnique({
    where: { hangul: rec.hangul },
  });
  let wordId = existingWord?.id;
  if (!wordId) {
    const validJamos = jamos.length
      ? await tx.jamo.findMany({
          where: { symbol: { in: jamos } },
          select: { id: true },
        })
      : [];
    const created = await tx.word.create({
      data: {
        hangul: rec.hangul,
        hanja: rec.hanja || "",
        normalizedSearch: rec.hangul + (rec.hanja || ""),
        jamos: {
          create: validJamos.map((j, position) => ({ jamoId: j.id, position })),
        },
      },
    });
    wordId = created.id;
  }

  const dup = await tx.wordSense.findUnique({
    where: {
      wordId_pronunciation_meaningVi: {
        wordId,
        pronunciation,
        meaningVi: rec.meaningVi,
      },
    },
  });
  if (dup) return { skipped: true, id: dup.id };

  const created = await tx.wordSense.create({
    data: {
      wordId,
      pronunciation,
      romanization,
      normalizedRoman: searchableRoman(romanization),
      sinoVi: rec.sinoVi || null,
      meaningVi: rec.meaningVi,
      normalizedVi: vietnamese(rec.meaningVi),
      pos: rec.pos,
      tag: rec.tag,
      level: rec.level || null,
      irregular: rec.irregular || null,
      usageNote: rec.usageNote || null,
      sourceId,
      batchId: batchId ?? null,
      reviewStatus,
    },
  });
  return { skipped: false, id: created.id };
}

export async function stageImport(actor: Actor, body: unknown) {
  permit(actor, ["ADMIN", "EDITOR"]);
  const input = z
    .object({
      format: z.enum(["csv", "json"]),
      content: z.string().min(2).max(1_500_000),
      source: sourceInput,
    })
    .parse(body);

  let rawRows: unknown[] = [];
  if (input.format === "csv") {
    rawRows = parse(input.content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as unknown[];
  } else {
    const parsed = JSON.parse(input.content) as unknown;
    rawRows = Array.isArray(parsed)
      ? parsed
      : z.object({ records: z.array(z.unknown()) }).parse(parsed).records;
  }
  check(rawRows.length > 0 && rawRows.length <= 2000, 400, "Cần từ 1 đến 2.000 dòng dữ liệu.");

  const valid: ImportRecord[] = [];
  const errors: { row: number; message: string }[] = [];
  rawRows.forEach((r, idx) => {
    const res = rowSchema.safeParse(r);
    if (res.success) valid.push(res.data);
    else errors.push({ row: idx + 1, message: res.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." });
  });

  const fileHash = digest(input.content);
  await mkdir(".storage", { recursive: true });
  await writeFile(join(".storage", fileHash), input.content, "utf8");

  return db.$transaction(async (tx) => {
    await lock(tx, "import");
    const srcHash = digest(JSON.stringify(input.source));
    const src = await tx.contentSource.upsert({
      where: { checksum: srcHash },
      create: { ...input.source, checksum: srcHash },
      update: {},
    });
    const batch = await tx.importBatch.upsert({
      where: { checksum: fileHash },
      create: {
        sourceId: src.id,
        checksum: fileHash,
        status: errors.length ? "INVALID" : "STAGED",
        records: json(valid),
        errors: { create: errors },
      },
      update: {},
      include: { errors: true },
    });
    return {
      batchId: batch.id,
      status: batch.status,
      validCount: valid.length,
      errors: batch.errors,
      preview: valid.slice(0, 10),
    };
  });
}

export async function commitOrRollback(
  actor: Actor,
  batchId: string,
  rollback = false,
) {
  permit(actor, ["ADMIN"]);
  return db.$transaction(async (tx) => {
    await lock(tx, "import");
    const batch = await tx.importBatch.findUnique({ where: { id: batchId } });
    check(batch, 404, "Không tìm thấy lô nhập.");

    if (rollback) {
      const used = await tx.lessonWord.count({
        where: { sense: { batchId } },
      });
      check(used === 0, 409, "Lô đã được bài học tham chiếu, không thể hoàn tác.");
      await tx.wordSense.updateMany({
        where: { batchId },
        data: { reviewStatus: "ARCHIVED" },
      });
      await tx.importBatch.update({
        where: { id: batchId },
        data: { status: "ROLLED_BACK" },
      });
      await tx.auditLog.create({
        data: { actor: actor.id, action: "import-rollback", target: batchId, diff: {} },
      });
      return { status: "ROLLED_BACK" };
    }

    check(batch.status === "STAGED", 409, "Lô không ở trạng thái sẵn sàng xác nhận.");
    const records = z.array(rowSchema).parse(batch.records);
    let created = 0;
    let skipped = 0;
    for (const r of records) {
      const res = await addWord(tx, r, batch.sourceId, batch.id, "DRAFT");
      if (res.skipped) skipped++;
      else created++;
    }
    await tx.importBatch.update({
      where: { id: batchId },
      data: { status: "COMMITTED" },
    });
    await tx.auditLog.create({
      data: {
        actor: actor.id,
        action: "import-commit",
        target: batchId,
        diff: { created, skipped },
      },
    });
    return { status: "COMMITTED", created, skipped };
  });
}
