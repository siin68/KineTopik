import { z } from "zod";
import { db, lock } from "@/server/repositories/db";
import { id, request } from "@/lib/validation";

const inputSchema = request.extend({
  senseId: id.optional(),
  hangul: z.string().trim().min(1).max(80),
  pronunciation: z.string().trim().min(1).max(80),
  romanization: z.string().max(120).default(""),
  sentence: z.string().max(400).optional(),
  sentencePronunciation: z.string().max(400).optional(),
  translationVi: z.string().max(400).optional(),
  ok: z.boolean(),
  soundMiss: z.boolean().default(false),
  batchimMiss: z.boolean().default(false),
  ruleTags: z.array(z.string().max(40)).max(8).default([]),
});

export function pronunciationList(userId: string) {
  return db.pronunciationItem.findMany({
    where: { userId },
    orderBy: [{ streak: "asc" }, { misses: "desc" }, { lastMissAt: "desc" }],
    take: 200,
  });
}

export async function pronunciationResult(userId: string, body: unknown) {
  const input = inputSchema.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, "pron:" + userId);
    const repeat = await tx.activityEvent.findUnique({
      where: { userId_requestId: { userId, requestId: input.requestId } },
    });
    if (repeat) {
      return tx.pronunciationItem.findUnique({
        where: {
          userId_hangul_pronunciation: {
            userId,
            hangul: input.hangul,
            pronunciation: input.pronunciation,
          },
        },
      });
    }

    await tx.activityEvent.create({
      data: {
        userId,
        type: "speak",
        subject: input.senseId ?? input.hangul,
        requestId: input.requestId,
        seconds: 10,
        detail: { ok: input.ok },
      },
    });

    if (input.ok) {
      const existing = await tx.pronunciationItem.findUnique({
        where: {
          userId_hangul_pronunciation: {
            userId,
            hangul: input.hangul,
            pronunciation: input.pronunciation,
          },
        },
      });
      if (!existing) return null;
      return tx.pronunciationItem.update({
        where: { id: existing.id },
        data: { streak: { increment: 1 } },
      });
    }

    return tx.pronunciationItem.upsert({
      where: {
        userId_hangul_pronunciation: {
          userId,
          hangul: input.hangul,
          pronunciation: input.pronunciation,
        },
      },
      create: {
        userId,
        senseId: input.senseId ?? null,
        hangul: input.hangul,
        pronunciation: input.pronunciation,
        romanization: input.romanization,
        sentence: input.sentence ?? null,
        sentencePronunciation: input.sentencePronunciation ?? null,
        translationVi: input.translationVi ?? null,
        misses: 1,
        soundMisses: input.soundMiss ? 1 : 0,
        batchimMisses: input.batchimMiss ? 1 : 0,
        ruleTags: input.ruleTags,
        streak: 0,
        lastMissAt: new Date(),
      },
      update: {
        misses: { increment: 1 },
        soundMisses: { increment: input.soundMiss ? 1 : 0 },
        batchimMisses: { increment: input.batchimMiss ? 1 : 0 },
        ruleTags: input.ruleTags,
        streak: 0,
        lastMissAt: new Date(),
      },
    });
  });
}
