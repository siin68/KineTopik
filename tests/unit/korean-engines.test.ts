import { describe, expect, it } from "vitest";
import {
  JAMO_LIST,
  appendJamo,
  backspaceJamo,
  composeSyllable,
  decomposeSyllable,
  disassembleToJamo,
  mapQwertyToJamo,
} from "@/lib/korean/hangul";
import { analyzePronunciation, romanize } from "@/lib/korean/phonology";
import { conjugateKorean, deinflectKorean } from "@/lib/korean/conjugation";
import { analyzeKoreanText, lookupReference } from "@/server/services/krdict";
import { KOREAN_CONTRAST_PAIRS, pickContrastRound } from "@/lib/korean/contrast";
import { unifiedRoadmap } from "@/lib/stages";

describe("Hangul Jamo & 2-Beolsik IME", () => {
  it("contains all 40 modern Hangul Jamo with stroke data", () => {
    expect(JAMO_LIST).toHaveLength(40);
    for (const j of JAMO_LIST) {
      expect(j.strokes.length).toBeGreaterThan(0);
      expect(j.mnemonicVi.length).toBeGreaterThan(10);
    }
  });

  it("decomposes and composes syllables accurately", () => {
    const d = decomposeSyllable("한");
    expect(d).toMatchObject({ cho: "ㅎ", jung: "ㅏ", jong: "ㄴ" });
    expect(composeSyllable("ㅎ", "ㅏ", "ㄴ")).toBe("한");
    expect(disassembleToJamo("한국")).toEqual(["ㅎ", "ㅏ", "ㄴ", "ㄱ", "ㅜ", "ㄱ"]);
  });

  it("composes Hangul live from QWERTY 2-Beolsik keys including batchim splitting and backspace", () => {
    // Type "한국어" -> g k s r n r d j
    let buf = "";
    for (const key of [..."gksrnrdj"]) {
      const j = mapQwertyToJamo(key);
      expect(j).toBeTruthy();
      buf = appendJamo(buf, j!);
    }
    expect(buf).toBe("한국어");

    // Verify batchim split on vowel input: "한" + "ㅏ" -> "하나"
    expect(appendJamo("한", "ㅏ")).toBe("하나");

    // Verify backspace strips Jamo step-by-step
    expect(backspaceJamo("한")).toBe("하");
    expect(backspaceJamo("하")).toBe("ㅎ");
  });
});

describe("Korean Standard Pronunciation Engine (표준발음법)", () => {
  it("handles liaison (연음화)", () => {
    const res = analyzePronunciation("한국어");
    expect(res.pronounced).toBe("한구거");
    expect(res.changed).toBe(true);
    expect(res.rules.some((r) => r.code === "liaison")).toBe(true);
  });

  it("handles nasalization (비음화)", () => {
    expect(analyzePronunciation("감사합니다").pronounced).toBe("감사함니다");
    expect(analyzePronunciation("작년").pronounced).toBe("장년");
    expect(analyzePronunciation("국물").pronounced).toBe("궁물");
    expect(romanize("감사합니다")).toBe("gamsahamnida");
  });

  it("handles liquidization (유음화)", () => {
    const res = analyzePronunciation("연락");
    expect(res.pronounced).toBe("열락");
    expect(res.rules.some((r) => r.code === "liquidization")).toBe(true);
  });

  it("handles aspiration (거센소리되기) and h-weakening (ㅎ 탈락)", () => {
    expect(analyzePronunciation("축하").pronounced).toBe("추카");
    expect(analyzePronunciation("좋다").pronounced).toBe("조타");
    expect(analyzePronunciation("좋아요").pronounced).toBe("조아요");
  });

  it("handles tensification (경음화) and palatalization (구개음화)", () => {
    expect(analyzePronunciation("학교").pronounced).toBe("학꾜");
    expect(romanize("학교")).toBe("hakkyo");
    expect(analyzePronunciation("식당").pronounced).toBe("식땅");
    expect(analyzePronunciation("같이").pronounced).toBe("가치");
  });
});

describe("Korean Verb/Adjective Conjugation & Morphological De-inflection", () => {
  it("conjugates regular, 하다, and all 7 irregular classes accurately", () => {
    expect(conjugateKorean("먹다")).toMatchObject({
      formalPresent: "먹습니다",
      politePresent: "먹어요",
      politePast: "먹었어요",
      politeFuture: "먹을 거예요",
    });
    expect(conjugateKorean("가다")).toMatchObject({
      formalPresent: "갑니다",
      politePresent: "가요",
      politePast: "갔어요",
    });
    expect(conjugateKorean("공부하다")).toMatchObject({
      formalPresent: "공부합니다",
      politePresent: "공부해요",
      politePast: "공부했어요",
    });
    // Irregulars
    expect(conjugateKorean("춥다")?.politePresent).toBe("추워요");
    expect(conjugateKorean("돕다")?.politePresent).toBe("도와요");
    expect(conjugateKorean("듣다")?.politePresent).toBe("들어요");
    expect(conjugateKorean("모르다")?.politePresent).toBe("몰라요");
    expect(conjugateKorean("아프다")?.politePresent).toBe("아파요");
    expect(conjugateKorean("그렇다")?.politePresent).toBe("그래요");
    expect(conjugateKorean("만들다")?.formalPresent).toBe("만듭니다");
  });

  it("de-inflects particles and conjugated verbs back to dictionary lemmas", () => {
    const nounCandidates = deinflectKorean("학교에서").map((c) => c.candidate);
    expect(nounCandidates).toContain("학교");

    const verbCandidates = deinflectKorean("공부했어요").map((c) => c.candidate);
    expect(verbCandidates).toContain("공부하다");

    const irregCandidates = deinflectKorean("추워요").map((c) => c.candidate);
    expect(irregCandidates).toContain("춥다");
  });
});

describe("NIKL KRDICT 54k Dictionary & Smart Korean Reader", () => {
  it("looks up Korean and Vietnamese terms in the bundled 54k KRDICT index", async () => {
    const koRes = await lookupReference("학교", 1, []);
    expect(koRes.total).toBeGreaterThan(0);
    expect(koRes.items[0].hangul).toBe("학교");
    expect(koRes.items[0].pronounced).toBe("학꾜");

    const viRes = await lookupReference("trường học", 1, []);
    expect(viRes.total).toBeGreaterThan(0);
  });

  it("analyzes a Korean sentence with morphological de-inflection and phonology rules", async () => {
    const res = await analyzeKoreanText("학교에서 한국어를 공부했어요.");
    expect(res.stats.totalWords).toBe(3);
    expect(res.stats.soundChanges).toBeGreaterThanOrEqual(2);
    const words = res.tokens.filter((t) => t.kind === "word");
    expect(words[0].lemma).toBe("학교");
    expect(words[1].pronounced).toBe("한구거를");
    expect(words[2].lemma).toBe("공부하다");
    expect(words[2].conjugation?.formalPresent).toBe("공부합니다");
  });
});

describe("Contrast Pairs & Unified Roadmap", () => {
  it("picks minimal pair rounds cleanly", () => {
    const round = pickContrastRound(KOREAN_CONTRAST_PAIRS, "laryngeal", 6);
    expect(round).toHaveLength(6);
    expect(round.every((q) => q.pair.category === "laryngeal")).toBe(true);
  });

  it("orders unified Korean roadmap starting with Hangul then TOPIK 1-6", () => {
    const sample = [
      { id: "1", slug: "topik-2", unit: { course: { track: "topik", level: "2" } } },
      { id: "2", slug: "hangul-1", unit: { course: { track: "hangul", level: "" } } },
      { id: "3", slug: "topik-1", unit: { course: { track: "topik", level: "1" } } },
    ];
    const map = unifiedRoadmap(sample);
    expect(map[0].track).toBe("hangul");
    expect(map[1].key).toBe("topik-1");
    expect(map[2].key).toBe("topik-2");
  });
});
