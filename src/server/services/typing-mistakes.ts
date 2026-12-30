import { db } from "@/server/repositories/db";

export async function typingList(userId: string) {
  const rows = await db.typingMistake.findMany({
    where: { userId, resolvedAt: null },
    orderBy: [{ wrong: "desc" }, { lastMissAt: "desc" }],
    take: 200,
  });
  const senses = rows.length
    ? await db.wordSense.findMany({
        where: {
          id: { in: rows.map((r) => r.cardId) },
          reviewStatus: "PUBLISHED",
        },
        include: { word: true },
      })
    : [];
  const byId = new Map(senses.map((s) => [s.id, s]));
  return rows.flatMap((r) => {
    const s = byId.get(r.cardId);
    if (!s) return [];
    return [
      {
        cardId: r.cardId,
        hangul: s.word.hangul,
        pronunciation: s.pronunciation,
        romanization: s.romanization,
        meaningVi: s.meaningVi,
        wrong: r.wrong,
        skips: r.skips,
        modeErrors: r.modeErrors,
        needsHangul: r.needsHangul,
        lastMissAt: r.lastMissAt,
      },
    ];
  });
}
