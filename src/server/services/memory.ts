import { z } from "zod";
import { db, json, lock } from "@/server/repositories/db";
import { id, request } from "@/lib/validation";
import { searchableRoman, typed } from "@/lib/normalization";
import { check } from "./security";
import { applyReview, enroll } from "./reviews";
import type { lesson as loadLesson } from "./catalog";

type LessonDetail = NonNullable<Awaited<ReturnType<typeof loadLesson>>>;

export function memoryWords(item: LessonDetail) {
  return item.senses.filter(
    (s) =>
      s.examples.length > 0 ||
      item.body.examples.some((ex) => ex.text.includes(s.word.hangul)),
  );
}

const command = z.discriminatedUnion("action", [
  request
    .extend({
      action: z.literal("recall"),
      lessonVersionId: id,
      senseId: id,
      guess: z.string().max(120).nullable(),
    })
    .strict(),
  request
    .extend({
      action: z.literal("speak"),
      lessonVersionId: id,
      senseId: id,
      recallRequestId: id,
      hint: z.boolean(),
      rating: z.int().min(1).max(3),
    })
    .strict(),
]);

export async function memoryAction(userId: string, body: unknown) {
  const input = command.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, "reviews" + userId);
    const link = await tx.lessonWord.findFirst({
      where: {
        lessonVersionId: input.lessonVersionId,
        senseId: input.senseId,
        sense: { reviewStatus: "PUBLISHED" },
        version: { activeFor: { status: "PUBLISHED" } },
      },
      include: {
        sense: { include: { word: true } },
      },
    });
    check(link, 404, "Không tìm thấy từ trong phiên bản bài hiện tại.");

    if (input.action === "recall") {
      const prior = await tx.activityEvent.findUnique({
        where: { userId_requestId: { userId, requestId: input.requestId } },
      });
      if (prior?.detail && typeof prior.detail === "object") {
        return prior.detail;
      }
      const s = link.sense;
      const guess = input.guess?.trim() ?? "";
      let result: "correct" | "phonetic" | "wrong" | "skip" = "skip";
      if (guess) {
        const gTyped = typed(guess);
        const gRom = searchableRoman(guess);
        if (
          gTyped === typed(s.word.hangul) ||
          gTyped === typed(s.pronunciation) ||
          (gRom && gRom === s.normalizedRoman)
        ) {
          result = "correct";
        } else {
          result = "wrong";
        }
      }
      const detail = {
        result,
        hangul: s.word.hangul,
        pronunciation: s.pronunciation,
        romanization: s.romanization,
        meaningVi: s.meaningVi,
        lessonVersionId: input.lessonVersionId,
      };
      await tx.activityEvent.create({
        data: {
          userId,
          type: "memory-recall",
          subject: input.senseId,
          requestId: input.requestId,
          seconds: 12,
          detail: json(detail),
        },
      });
      return detail;
    }

    // action === "speak"
    const recallEvt = await tx.activityEvent.findUnique({
      where: {
        userId_requestId: { userId, requestId: input.recallRequestId },
      },
    });
    check(
      recallEvt &&
        recallEvt.type === "memory-recall" &&
        recallEvt.subject === input.senseId,
      400,
      "Lượt nhớ từ không hợp lệ.",
    );
    const prevSay = await tx.activityEvent.findUnique({
      where: { userId_requestId: { userId, requestId: input.requestId } },
    });
    if (prevSay?.detail && typeof prevSay.detail === "object") {
      return prevSay.detail;
    }

    const recallDetail = recallEvt.detail as { result?: string } | null;
    const recalledOk = recallDetail?.result === "correct";
    const effectiveRating =
      input.rating === 1 ? 1 : input.hint || !recalledOk ? Math.min(2, input.rating) : input.rating;

    await enroll(tx, userId, [input.senseId], "SAY");
    const card = await tx.reviewCard.findUniqueOrThrow({
      where: {
        userId_senseId_direction: {
          userId,
          senseId: input.senseId,
          direction: "SAY",
        },
      },
    });
    const now = new Date();
    let scheduled = false;
    let dueAt = card.dueAt;
    if (card.dueAt <= now) {
      const rated = await applyReview(tx, userId, card.id, {
        requestId: input.requestId,
        expectedVersion: card.version,
        rating: effectiveRating,
      });
      scheduled = true;
      dueAt = rated.dueAt;
    }

    const detail = {
      rating: effectiveRating,
      hint: input.hint,
      scheduled,
      dueAt: dueAt.toISOString(),
    };
    await tx.activityEvent.create({
      data: {
        userId,
        type: "memory-say",
        subject: input.senseId,
        requestId: input.requestId,
        seconds: 15,
        detail: json(detail),
      },
    });
    return detail;
  });
}
