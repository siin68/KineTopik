import { randomInt } from "node:crypto";
import { z } from "zod";
import { db, json, lock } from "@/server/repositories/db";
import { type TypingRound } from "@/generated/prisma/client";
import { id, request } from "@/lib/validation";
import { searchableRoman, typed } from "@/lib/normalization";
import { check } from "./security";

const cardSchema = z.object({
  id: z.string(),
  hangul: z.string(),
  pronunciation: z.string(),
  romanization: z.string(),
  meaningVi: z.string(),
  syllables: z.number().int().positive(),
  setId: z.string().optional(),
});

const turnSchema = z.object({
  requestId: z.string(),
  correct: z.boolean(),
  skipped: z.boolean(),
  points: z.number().int().nonnegative(),
  modeMismatch: z.boolean().optional(),
});

type Card = z.infer<typeof cardSchema>;

const command = z.discriminatedUnion("action", [
  request
    .extend({
      action: z.literal("study"),
      ids: z.array(id).min(1).max(10),
    })
    .strict(),
  request
    .extend({
      action: z.literal("select"),
      ids: z.array(id).min(1).max(500),
    })
    .strict(),
  request
    .extend({
      action: z.literal("start"),
      seconds: z.union([z.literal(30), z.literal(60), z.literal(120)]).default(60),
      mode: z.enum(["hangul", "roman"]).default("hangul"),
      setId: id.optional(),
    })
    .strict(),
  request
    .extend({
      action: z.literal("answer"),
      roundId: id,
      expectedVersion: z.int().nonnegative(),
      guess: z.string().max(120).nullable(),
    })
    .strict(),
]);

function shuffle<T>(items: T[]) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function toCard(s: {
  id: string;
  pronunciation: string;
  romanization: string;
  meaningVi: string;
  word: { hangul: string };
}): Card {
  return {
    id: s.id,
    hangul: s.word.hangul,
    pronunciation: s.pronunciation,
    romanization: s.romanization,
    meaningVi: s.meaningVi,
    syllables: [...s.word.hangul.replace(/\s+/g, "")].length,
  };
}

async function learnedPool(userId: string): Promise<Card[]> {
  const [doneLessons, reviewEvents, studyEvents] = await Promise.all([
    db.lessonProgress.findMany({
      where: { userId, completedAt: { not: null } },
      include: {
        lesson: {
          include: {
            current: {
              include: {
                words: {
                  include: { sense: { include: { word: true } } },
                },
              },
            },
          },
        },
      },
    }),
    db.activityEvent.findMany({
      where: { userId, type: { in: ["review", "typing-study"] } },
      select: { subject: true },
    }),
    db.savedWord.findMany({
      where: { userId, sense: { reviewStatus: "PUBLISHED" } },
      include: { sense: { include: { word: true } } },
    }),
  ]);
  const map = new Map<string, Card>();
  for (const p of doneLessons) {
    for (const lw of p.lesson.current?.words ?? []) {
      if (lw.sense.reviewStatus === "PUBLISHED") {
        map.set(lw.sense.id, toCard(lw.sense));
      }
    }
  }
  const extraIds = [
    ...new Set(reviewEvents.map((e) => e.subject)),
  ].filter((sid) => !map.has(sid));
  if (extraIds.length) {
    const senses = await db.wordSense.findMany({
      where: { id: { in: extraIds }, reviewStatus: "PUBLISHED" },
      include: { word: true },
    });
    for (const s of senses) map.set(s.id, toCard(s));
  }
  for (const sw of studyEvents) {
    if (!map.has(sw.sense.id)) map.set(sw.sense.id, toCard(sw.sense));
  }
  return [...map.values()];
}

function roundView(row: TypingRound) {
  const deck = z.array(cardSchema).parse(row.deck);
  const turns = z.array(turnSchema).parse(row.turns);
  const now = Date.now();
  const expired = now >= row.deadline.getTime();
  const finished = expired || turns.length >= deck.length;
  const current = finished ? null : deck[turns.length];
  let streak = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i].correct) streak++;
    else break;
  }
  const lastIdx = turns.length - 1;
  const last =
    lastIdx >= 0
      ? {
          ...deck[lastIdx],
          correct: turns[lastIdx].correct,
          skipped: turns[lastIdx].skipped,
          points: turns[lastIdx].points,
          modeMismatch: turns[lastIdx].modeMismatch ?? false,
        }
      : null;

  return {
    id: row.id,
    mode: row.mode as "hangul" | "roman",
    seconds: row.seconds,
    score: row.score,
    streak,
    version: turns.length,
    total: deck.length,
    remainingMs: Math.max(0, row.deadline.getTime() - now),
    finished,
    setId: deck[0]?.setId ?? null,
    current: current
      ? {
          id: current.id,
          meaningVi: current.meaningVi,
          syllables: current.syllables,
        }
      : null,
    last,
    results: finished
      ? turns.map((t, i) => ({
          ...deck[i],
          correct: t.correct,
          skipped: t.skipped,
          points: t.points,
        }))
      : [],
  };
}

export async function starter() {
  const lesson = await db.lesson.findFirst({
    where: {
      slug: { in: ["topik-1-chao-hoi", "hangul-nguyen-am"] },
      status: "PUBLISHED",
    },
    include: {
      current: {
        include: {
          words: {
            orderBy: { position: "asc" },
            take: 5,
            include: { sense: { include: { word: true } } },
          },
        },
      },
    },
  });
  return (lesson?.current?.words ?? []).map((w) => toCard(w.sense));
}

export async function gameLobby(userId: string) {
  const [pool, latest, bests] = await Promise.all([
    learnedPool(userId),
    db.typingRound.findFirst({
      where: { userId },
      orderBy: { startedAt: "desc" },
    }),
    db.typingRound.groupBy({
      by: ["seconds", "mode"],
      where: { userId },
      _max: { score: true },
    }),
  ]);
  const active =
    latest &&
    Date.now() < latest.deadline.getTime() &&
    z.array(turnSchema).parse(latest.turns).length <
      z.array(cardSchema).parse(latest.deck).length
      ? roundView(latest)
      : null;

  return {
    poolCount: pool.length,
    active,
    bests: bests.map((b) => ({
      seconds: b.seconds,
      mode: b.mode,
      score: b._max.score ?? 0,
    })),
  };
}

export async function getRound(userId: string, roundId: string) {
  const row = await db.typingRound.findFirst({
    where: { id: roundId, userId },
  });
  check(row, 404, "Không tìm thấy lượt chơi.");
  return roundView(row);
}

export async function play(userId: string, body: unknown) {
  const input = command.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, "typing:" + userId);

    if (input.action === "study") {
      const senses = await tx.wordSense.findMany({
        where: { id: { in: input.ids }, reviewStatus: "PUBLISHED" },
        select: { id: true },
      });
      check(senses.length === input.ids.length, 404, "Từ học nhanh không hợp lệ.");
      for (const s of senses) {
        await tx.activityEvent.upsert({
          where: {
            userId_requestId: {
              userId,
              requestId: `typing-study-${s.id}`,
            },
          },
          create: {
            userId,
            type: "typing-study",
            subject: s.id,
            requestId: `typing-study-${s.id}`,
          },
          update: {},
        });
      }
      return { added: senses.length };
    }

    if (input.action === "select") {
      const unique = [...new Set(input.ids)];
      const senses = await tx.wordSense.findMany({
        where: { id: { in: unique }, reviewStatus: "PUBLISHED" },
        select: { id: true },
      });
      check(senses.length > 0, 400, "Chưa chọn từ hợp lệ.");
      const setId = input.requestId;
      await tx.activityEvent.upsert({
        where: { userId_requestId: { userId, requestId: "typing-set-" + setId } },
        create: {
          userId,
          type: "typing-set",
          subject: setId,
          requestId: "typing-set-" + setId,
          detail: json({ ids: senses.map((s) => s.id) }),
        },
        update: {},
      });
      return { setId, count: senses.length };
    }

    if (input.action === "start") {
      const repeat = await tx.typingRound.findUnique({
        where: { userId_requestId: { userId, requestId: input.requestId } },
      });
      if (repeat) return roundView(repeat);

      let cards: Card[];
      if (input.setId) {
        const evt = await tx.activityEvent.findUnique({
          where: {
            userId_requestId: { userId, requestId: "typing-set-" + input.setId },
          },
        });
        check(evt, 404, "Không tìm thấy bộ từ đã chọn.");
        const ids = z
          .object({ ids: z.array(id) })
          .parse(evt.detail).ids;
        const senses = await tx.wordSense.findMany({
          where: { id: { in: ids }, reviewStatus: "PUBLISHED" },
          include: { word: true },
        });
        cards = senses.map(toCard);
      } else {
        cards = await learnedPool(userId);
      }
      check(cards.length > 0, 409, "Bạn chưa có từ nào để chơi. Hãy học nhanh 5 từ trước.");
      const deck = shuffle(cards);
      if (input.setId && deck[0]) deck[0].setId = input.setId;
      const now = new Date();
      const row = await tx.typingRound.create({
        data: {
          userId,
          requestId: input.requestId,
          startedAt: now,
          deadline: new Date(now.getTime() + input.seconds * 1000),
          seconds: input.seconds,
          mode: input.mode,
          score: 0,
          deck: json(deck),
          turns: [],
        },
      });
      return roundView(row);
    }

    // action === "answer"
    const row = await tx.typingRound.findFirst({
      where: { id: input.roundId, userId },
    });
    check(row, 404, "Không tìm thấy ván chơi.");
    const deck = z.array(cardSchema).parse(row.deck);
    const turns = z.array(turnSchema).parse(row.turns);
    if (turns.some((t) => t.requestId === input.requestId)) {
      return roundView(row);
    }
    check(
      turns.length === input.expectedVersion,
      409,
      "Trạng thái ván chơi đã thay đổi.",
    );
    check(
      Date.now() < row.deadline.getTime() && turns.length < deck.length,
      409,
      "Ván chơi đã hết giờ hoặc hoàn tất.",
    );

    const card = deck[turns.length];
    const skipped = input.guess === null || !input.guess.trim();
    const rawGuess = input.guess?.trim() ?? "";

    let correct = false;
    let modeMismatch = false;
    if (!skipped) {
      const hangulMatch = typed(rawGuess) === typed(card.hangul);
      const pronMatch = typed(rawGuess) === typed(card.pronunciation);
      const romanMatch =
        searchableRoman(rawGuess) !== "" &&
        searchableRoman(rawGuess) === searchableRoman(card.romanization);

      if (row.mode === "hangul") {
        correct = hangulMatch;
        if (!correct && (romanMatch || pronMatch)) modeMismatch = true;
      } else {
        correct = romanMatch || hangulMatch;
      }
    }

    let streak = 0;
    for (let i = turns.length - 1; i >= 0; i--) {
      if (turns[i].correct) streak++;
      else break;
    }
    const points = correct ? Math.min(20, 10 + streak * 2) : 0;
    turns.push({
      requestId: input.requestId,
      correct,
      skipped,
      points,
      modeMismatch,
    });

    const updated = await tx.typingRound.update({
      where: { id: row.id },
      data: { score: row.score + points, turns: json(turns) },
    });

    // Update TypingMistake tracker
    if (correct) {
      await tx.typingMistake.updateMany({
        where: {
          userId,
          cardId: card.id,
          resolvedAt: null,
          ...(row.mode === "roman" ? { needsHangul: false } : {}),
        },
        data: { resolvedAt: new Date(), needsHangul: false },
      });
    } else {
      await tx.typingMistake.upsert({
        where: { userId_cardId: { userId, cardId: card.id } },
        create: {
          userId,
          cardId: card.id,
          wrong: skipped ? 0 : 1,
          skips: skipped ? 1 : 0,
          modeErrors: modeMismatch ? 1 : 0,
          needsHangul: row.mode === "hangul",
          lastMissAt: new Date(),
          resolvedAt: null,
        },
        update: {
          wrong: { increment: skipped ? 0 : 1 },
          skips: { increment: skipped ? 1 : 0 },
          modeErrors: { increment: modeMismatch ? 1 : 0 },
          ...(row.mode === "hangul" ? { needsHangul: true } : {}),
          lastMissAt: new Date(),
          resolvedAt: null,
        },
      });
    }

    return roundView(updated);
  });
}
