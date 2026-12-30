import { describe, expect, it, afterAll } from "vitest";
import { db } from "@/server/repositories/db";
import { catalog, coverage, lesson, search } from "@/server/services/catalog";
import { createAccount, authorize } from "@/server/auth/accounts";
import { begin, recordAnswer, submit, attempt } from "@/server/services/attempts";
import { due, rate } from "@/server/services/reviews";
import { gameLobby, play, starter } from "@/server/services/typing";
import { advancePage, playAdvance } from "@/server/services/advance";
import { memoryAction } from "@/server/services/memory";
import { stats } from "@/server/services/stats";

afterAll(async () => {
  await db.$disconnect();
});

describe("Kinetopik Fullstack Server Integration", () => {
  it("seeds 24 published Korean lessons, 240 words, 40 Jamo, and 288 exercises", async () => {
    const [all, cov] = await Promise.all([catalog(), coverage()]);
    expect(all.length).toBeGreaterThanOrEqual(24);
    expect(cov.lessons).toBeGreaterThanOrEqual(24);
    expect(cov.words).toBeGreaterThanOrEqual(240);
    expect(cov.jamos).toBe(40);
    expect(cov.questions).toBeGreaterThanOrEqual(288);
  });

  it("supports guest creation, upgrade to registered account, lesson attempt, FSRS review, typing game, memory, and advance", async () => {
    // 1. Guest user
    const guest = await authorize({ guest: "true" });
    expect(guest?.id).toBeTruthy();

    // 2. Upgrade guest to real account
    const email = `learner-${Date.now()}@kinetopik.test`;
    const reg = await createAccount(
      { name: "Minh Hàn", email, password: "KoreanPassword123!" },
      guest!.id,
    );
    expect(reg.code.length).toBeGreaterThan(20);

    // 3. Dictionary search returns both curriculum and 54k KRDICT results
    const found = await search({ q: "학교" });
    expect(found.items.length).toBeGreaterThan(0);
    expect(found.reference).toBeTruthy();

    // 4. Start and complete a lesson attempt -> auto-enrolls FSRS cards
    const l = await lesson("topik-1-chao-hoi");
    expect(l).toBeTruthy();
    const started = await begin(guest!.id, { lessonId: l!.lessonId });
    const session = await attempt(guest!.id, started.id);
    expect(session.items.length).toBe(12);

    for (const q of session.items) {
      await recordAnswer(guest!.id, started.id, {
        requestId: crypto.randomUUID(),
        exerciseId: q.id,
        answer: { type: "skip" },
      });
    }
    const done = await submit(guest!.id, started.id, {
      requestId: crypto.randomUUID(),
    });
    expect(done.score).toBe(0);

    // 5. FSRS cards due & rate + undo
    const cards = await due(guest!.id);
    expect(cards.length).toBeGreaterThan(0);
    const rated = await rate(guest!.id, cards[0].id, {
      requestId: crypto.randomUUID(),
      expectedVersion: cards[0].version,
      rating: 3,
    });
    expect(rated.version).toBe(1);
    const undone = await rate(
      guest!.id,
      cards[0].id,
      { requestId: crypto.randomUUID(), expectedVersion: 1 },
      true,
    );
    expect(undone.version).toBe(2);

    // 6. Jinju Typing Game: starter study + start round + answer
    const starterList = await starter();
    expect(starterList.length).toBe(5);
    const lobby = await gameLobby(guest!.id);
    expect(lobby.poolCount).toBeGreaterThan(0);
    const round = await play(guest!.id, {
      action: "start",
      requestId: crypto.randomUUID(),
      seconds: 60,
      mode: "roman",
    });
    expect("current" in round && round.current).toBeTruthy();

    // 7. Memory recall + speak
    const recallReq = crypto.randomUUID();
    await memoryAction(guest!.id, {
      action: "recall",
      requestId: recallReq,
      lessonVersionId: l!.id,
      senseId: l!.senses[0].id,
      guess: l!.senses[0].word.hangul,
    });
    const spoken = await memoryAction(guest!.id, {
      action: "speak",
      requestId: crypto.randomUUID(),
      lessonVersionId: l!.id,
      senseId: l!.senses[0].id,
      recallRequestId: recallReq,
      hint: false,
      rating: 3,
    });
    expect(spoken).toBeTruthy();

    // 8. Advance check scope & start
    const adv = await advancePage(guest!.id, "topik-1-chao-hoi");
    expect(adv).toBeTruthy();
    const advRound = await playAdvance(guest!.id, {
      action: "start",
      requestId: crypto.randomUUID(),
      slug: adv!.slug,
      revision: adv!.revision,
    });
    expect(advRound.status).toBe("OPEN");

    // 9. Stats aggregate cleanly
    const s = await stats(guest!.id);
    expect(s.done).toContain("topik-1-chao-hoi");

    // Clean up test user
    await db.user.delete({ where: { id: guest!.id } });
  });
});
