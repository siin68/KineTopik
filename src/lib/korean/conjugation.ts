// Korean Verb & Adjective Conjugation Engine + Morphological De-inflector for Smart Reader.

import {
  composeSyllable,
  decomposeSyllable,
  isHangulSyllable,
} from "./hangul";
import { analyzePronunciation } from "./phonology";

export type IrregularType =
  | "regular"
  | "하다"
  | "ㅂ"
  | "ㄷ"
  | "ㅅ"
  | "르"
  | "으"
  | "ㅎ"
  | "ㄹ";

export type ConjugationTable = {
  base: string;
  stem: string;
  irregular: IrregularType;
  formalPresent: string;   // -습니다 / -ㅂ니다 (Trang trọng)
  politePresent: string;   // -아요 / -어요 / -해요 (Lịch sự thân mật)
  politePast: string;      // -았어요 / -었어요 / -했어요 (Quá khứ)
  politeFuture: string;    // -(으)ㄹ 거예요 (Tương lai)
  honorific: string;       // -(으)세요 (Kính ngữ)
  casual: string;          // 반말 (Thân mật)
  ruleNoteVi: string;
};

const BRIGHT_VOWELS = new Set(["ㅏ", "ㅗ"]);

// Common irregular lexical sets when irregular type is not explicitly passed
const B_IRREGULAR = new Set([
  "춥다", "덥다", "어렵다", "쉽다", "맵다", "무겁다", "가볍다", "반갑다",
  "고맙다", "아름답다", "돕다", "곱다", "가깝다", "즐겁다", "뜨겁다", "차갑다", "무섭다",
]);
const D_IRREGULAR = new Set(["듣다", "걷다", "묻다", "싣다", "깨닫다"]);
const S_IRREGULAR = new Set(["낫다", "짓다", "붓다", "젓다", "긋다", "잇다"]);
const H_IRREGULAR = new Set(["그렇다", "이렇다", "저렇다", "어떻다", "빨갛다", "파랗다", "하얗다", "노랗다"]);
const REU_IRREGULAR = new Set(["모르다", "빠르다", "부르다", "고르다", "다르다", "자르다", "기르다", "오르다", "흐르다"]);

export function detectIrregular(base: string): IrregularType {
  if (!base.endsWith("다") || base.length < 2) return "regular";
  if (base.endsWith("하다")) return "하다";
  if (B_IRREGULAR.has(base)) return "ㅂ";
  if (D_IRREGULAR.has(base)) return "ㄷ";
  if (S_IRREGULAR.has(base)) return "ㅅ";
  if (H_IRREGULAR.has(base)) return "ㅎ";
  if (REU_IRREGULAR.has(base)) return "르";
  const stem = base.slice(0, -1);
  const last = stem.slice(-1);
  const d = decomposeSyllable(last);
  if (!d) return "regular";
  if (d.jong === "ㄹ") return "ㄹ";
  if (d.jung === "ㅡ" && !d.jong) return "으";
  return "regular";
}

function addVowelEnding(
  stem: string,
  irregular: IrregularType,
): { polite: string; pastStem: string; note: string } {
  if (irregular === "하다") {
    const prefix = stem.slice(0, -1);
    return {
      polite: prefix + "해요",
      pastStem: prefix + "했",
      note: "Động/tính từ kết thúc bằng 하다 luôn đổi thành 해요 (quá khứ 했어요).",
    };
  }

  const head = stem.slice(0, -1);
  const last = stem.slice(-1);
  const d = decomposeSyllable(last);
  if (!d) {
    return { polite: stem + "어요", pastStem: stem + "었", note: "Chia đuôi lịch sự -어요." };
  }

  // ㅂ irregular: 춥다 -> 추워요, 돕다 -> 도와요
  if (irregular === "ㅂ" && d.jong === "ㅂ") {
    const dropped = composeSyllable(d.cho, d.jung, "")!;
    const useWa = stem === "돕" || stem === "곱";
    return {
      polite: head + dropped + (useWa ? "와요" : "워요"),
      pastStem: head + dropped + (useWa ? "왔" : "웠"),
      note: useWa
        ? "Bất quy tắc ㅂ (돕다/곱다): bỏ ㅂ thêm 오 + 아요 → 와요."
        : "Bất quy tắc ㅂ: bỏ ㅂ đổi thành 우 + 어요 → 워요.",
    };
  }

  // ㄷ irregular: 듣다 -> 들어요
  if (irregular === "ㄷ" && d.jong === "ㄷ") {
    const changed = composeSyllable(d.cho, d.jung, "ㄹ")!;
    const bright = BRIGHT_VOWELS.has(d.jung);
    return {
      polite: head + changed + (bright ? "아요" : "어요"),
      pastStem: head + changed + (bright ? "았" : "었"),
      note: "Bất quy tắc ㄷ: trước nguyên âm, ㄷ đổi thành ㄹ (듣다 → 들어요).",
    };
  }

  // ㅅ irregular: 짓다 -> 지어요
  if (irregular === "ㅅ" && d.jong === "ㅅ") {
    const dropped = composeSyllable(d.cho, d.jung, "")!;
    const bright = BRIGHT_VOWELS.has(d.jung);
    return {
      polite: head + dropped + (bright ? "아요" : "어요"),
      pastStem: head + dropped + (bright ? "았" : "었"),
      note: "Bất quy tắc ㅅ: trước nguyên âm, bỏ ㅅ và không gộp nguyên âm (짓다 → 지어요).",
    };
  }

  // 르 irregular: 모르다 -> 몰라요, 부르다 -> 불러요
  if (irregular === "르" && last === "르" && head.length > 0) {
    const prev = head.slice(-1);
    const pd = decomposeSyllable(prev);
    if (pd) {
      const prevWithL = composeSyllable(pd.cho, pd.jung, "ㄹ")!;
      const bright = BRIGHT_VOWELS.has(pd.jung);
      return {
        polite: head.slice(0, -1) + prevWithL + (bright ? "라요" : "러요"),
        pastStem: head.slice(0, -1) + prevWithL + (bright ? "랐" : "렀"),
        note: "Bất quy tắc 르: bỏ ㅡ, thêm ㄹ vào âm trước rồi chia 라요/러요 (모르다 → 몰라요).",
      };
    }
  }

  // ㅎ irregular: 그렇다 -> 그래요
  if (irregular === "ㅎ" && d.jong === "ㅎ") {
    const vowel = d.jung === "ㅑ" || d.jung === "ㅕ" ? "ㅒ" : "ㅐ";
    const merged = composeSyllable(d.cho, vowel, "")!;
    const past = composeSyllable(d.cho, vowel, "ㅆ")!;
    return {
      polite: head + merged + "요",
      pastStem: head + past,
      note: "Bất quy tắc ㅎ: bỏ ㅎ và gộp nguyên âm thành 애/얘 (어떻다 → 어때요).",
    };
  }

  // 으 irregular: 쓰다 -> 써요, 바쁘다 -> 바빠요
  if ((irregular === "으" || d.jung === "ㅡ") && !d.jong && d.jung === "ㅡ") {
    const prev = head.slice(-1);
    const pd = prev ? decomposeSyllable(prev) : null;
    const bright = pd ? BRIGHT_VOWELS.has(pd.jung) : false;
    const targetV = bright ? "ㅏ" : "ㅓ";
    const merged = composeSyllable(d.cho, targetV, "")!;
    const past = composeSyllable(d.cho, targetV, "ㅆ")!;
    return {
      polite: head + merged + "요",
      pastStem: head + past,
      note: "Bất quy tắc ㅡ: bỏ ㅡ rồi xét nguyên âm đứng trước (바쁘다 → 바빠요, 쓰다 → 써요).",
    };
  }

  // Regular with batchim
  if (d.jong) {
    const bright = BRIGHT_VOWELS.has(d.jung);
    return {
      polite: stem + (bright ? "아요" : "어요"),
      pastStem: stem + (bright ? "았" : "었"),
      note: bright
        ? "Thân từ có phụ âm cuối và chứa nguyên âm sáng (ㅏ/ㅗ) → cộng -아요."
        : "Thân từ có phụ âm cuối (không phải ㅏ/ㅗ) → cộng -어요.",
    };
  }

  // Regular without batchim: vowel contraction
  if (d.jung === "ㅏ" || d.jung === "ㅐ" || d.jung === "ㅓ" || d.jung === "ㅔ") {
    return {
      polite: stem + "요",
      pastStem: head + composeSyllable(d.cho, d.jung, "ㅆ")!,
      note: "Thân từ kết thúc bằng nguyên âm ㅏ/ㅓ/ㅐ/ㅔ không có Batchim → gộp nguyên âm rồi thêm 요.",
    };
  }
  if (d.jung === "ㅗ") {
    return {
      polite: head + composeSyllable(d.cho, "ㅘ", "")! + "요",
      pastStem: head + composeSyllable(d.cho, "ㅘ", "ㅆ")!,
      note: "Nguyên âm ㅗ + 아 gộp thành 와 (오다 → 와요, 보다 → 봐요).",
    };
  }
  if (d.jung === "ㅜ") {
    return {
      polite: head + composeSyllable(d.cho, "ㅝ", "")! + "요",
      pastStem: head + composeSyllable(d.cho, "ㅝ", "ㅆ")!,
      note: "Nguyên âm ㅜ + 어 gộp thành 워 (배우다 → 배워요).",
    };
  }
  if (d.jung === "ㅣ") {
    return {
      polite: head + composeSyllable(d.cho, "ㅕ", "")! + "요",
      pastStem: head + composeSyllable(d.cho, "ㅕ", "ㅆ")!,
      note: "Nguyên âm ㅣ + 어 gộp thành 여 (마시다 → 마셔요).",
    };
  }
  return {
    polite: stem + "어요",
    pastStem: stem + "었",
    note: "Cộng đuôi lịch sự thân mật -어요.",
  };
}

export function conjugateKorean(
  dictionaryForm: string,
  explicitIrregular?: string | null,
): ConjugationTable | null {
  const base = dictionaryForm.trim().normalize("NFC");
  if (!base.endsWith("다") || base.length < 2) return null;
  const stem = base.slice(0, -1);
  const last = stem.slice(-1);
  const d = decomposeSyllable(last);
  if (!d) return null;

  const validTypes: IrregularType[] = [
    "regular", "하다", "ㅂ", "ㄷ", "ㅅ", "르", "으", "ㅎ", "ㄹ",
  ];
  const irregular: IrregularType =
    explicitIrregular && validTypes.includes(explicitIrregular as IrregularType)
      ? (explicitIrregular as IrregularType)
      : detectIrregular(base);

  const head = stem.slice(0, -1);

  // 1. Formal polite (-습니다 / -ㅂ니다)
  let formalPresent: string;
  if (irregular === "ㄹ" && d.jong === "ㄹ") {
    formalPresent = head + composeSyllable(d.cho, d.jung, "ㅂ")! + "니다";
  } else if (d.jong) {
    formalPresent = stem + "습니다";
  } else {
    formalPresent = head + composeSyllable(d.cho, d.jung, "ㅂ")! + "니다";
  }

  // 2. Polite informal (-아요 / -어요 / -해요) & Past (-았/었어요)
  const { polite: politePresent, pastStem, note } = addVowelEnding(stem, irregular);
  const politePast = pastStem + "어요";
  const casual = politePresent.endsWith("요")
    ? politePresent.slice(0, -1)
    : politePresent;

  // 3. Future (-(으)ㄹ 거예요) & Honorific (-(으)세요)
  let politeFuture: string;
  let honorific: string;
  if (irregular === "ㄹ" && d.jong === "ㄹ") {
    politeFuture = stem + " 거예요";
    honorific = head + composeSyllable(d.cho, d.jung, "")! + "세요";
  } else if (irregular === "ㅂ" && d.jong === "ㅂ") {
    const drop = head + composeSyllable(d.cho, d.jung, "")!;
    politeFuture = drop + "울 거예요";
    honorific = drop + "우세요";
  } else if (irregular === "ㄷ" && d.jong === "ㄷ") {
    const changed = head + composeSyllable(d.cho, d.jung, "ㄹ")!;
    politeFuture = changed + "을 거예요";
    honorific = changed + "으세요";
  } else if (irregular === "ㅅ" && d.jong === "ㅅ") {
    const drop = head + composeSyllable(d.cho, d.jung, "")!;
    politeFuture = drop + "을 거예요";
    honorific = drop + "으세요";
  } else if (irregular === "ㅎ" && d.jong === "ㅎ") {
    const drop = head + composeSyllable(d.cho, d.jung, "")!;
    politeFuture = drop + "ㄹ 거예요";
    honorific = drop + "세요";
  } else if (d.jong) {
    politeFuture = stem + "을 거예요";
    honorific = stem + "으세요";
  } else {
    politeFuture = head + composeSyllable(d.cho, d.jung, "ㄹ")! + " 거예요";
    honorific = stem + "세요";
  }

  // Special lexical honorifics
  if (base === "먹다") honorific = "드세요 (hoặc 먹으세요)";
  if (base === "자다") honorific = "주무세요";
  if (base === "있다") honorific = "계세요";

  return {
    base,
    stem,
    irregular,
    formalPresent,
    politePresent,
    politePast,
    politeFuture,
    honorific,
    casual,
    ruleNoteVi: note,
  };
}

// Morphological candidate generator for Smart Korean Reader:
// Given an inflected Korean word (eojeol), returns candidate dictionary headwords ordered by specificity.
const PARTICLES = [
  "에서는", "에서도", "으로는", "으로도", "에게는", "한테는", "까지는", "부터는",
  "에서", "으로", "에게", "한테", "까지", "부터", "처럼", "보다", "하고", "이랑", "께서", "께",
  "은", "는", "이", "가", "을", "를", "에", "의", "도", "만", "로", "와", "과", "랑", "요",
];

const VERB_ENDINGS = [
  "습니다", "습니까", "했어요", "합니다", "하세요", "할게요", "하겠습니다",
  "았어요", "었어요", "겠어요", "으세요", "세요", "고싶어요", "지만", "는데", "는데요",
  "아요", "어요", "해요", "네요", "군요", "까요", "나요", "아서", "어서", "해서",
  "으면", "면", "고", "서", "니", "니까", "으니까", "는", "은", "을", "ㄹ",
];

export function deinflectKorean(token: string): { candidate: string; suffix: string }[] {
  const clean = token.trim().normalize("NFC");
  if (!clean || ![...clean].every(isHangulSyllable)) return [];
  const results: { candidate: string; suffix: string }[] = [{ candidate: clean, suffix: "" }];
  const seen = new Set<string>([clean]);
  const push = (candidate: string, suffix: string) => {
    if (candidate.length >= 1 && !seen.has(candidate)) {
      seen.add(candidate);
      results.push({ candidate, suffix });
    }
  };

  // 1. Strip noun particles (조사)
  for (const p of PARTICLES) {
    if (clean.length > p.length && clean.endsWith(p)) {
      push(clean.slice(0, -p.length), p);
    }
  }

  // 2. Strip formal -ㅂ니다 / -ㅂ니까 (e.g., 갑니다 -> 가다, 합니다 -> 하다)
  if (clean.length >= 3 && (clean.endsWith("니다") || clean.endsWith("니까"))) {
    const pre = clean.slice(0, -2);
    const d = decomposeSyllable(pre.slice(-1));
    if (d?.jong === "ㅂ") {
      const bare = pre.slice(0, -1) + composeSyllable(d.cho, d.jung, "")!;
      push(bare + "다", "ㅂ" + clean.slice(-2));
      const withL = pre.slice(0, -1) + composeSyllable(d.cho, d.jung, "ㄹ")!;
      push(withL + "다", "ㅂ" + clean.slice(-2));
    }
  }

  // 3. 하다 contractions (해요, 했어요, 합니다, 하세요, 해서 -> ~하다)
  for (const ha of ["했어요", "합니다", "하세요", "해요", "해서", "하고", "하면", "하는", "한", "할"]) {
    if (clean.length > ha.length && clean.endsWith(ha)) {
      push(clean.slice(0, -ha.length) + "하다", ha);
      push(clean.slice(0, -ha.length), ha);
    }
  }

  // 4. Generic verb endings -> stem + 다
  for (const end of VERB_ENDINGS) {
    if (clean.length > end.length && clean.endsWith(end)) {
      const stem = clean.slice(0, -end.length);
      push(stem + "다", end);
      // ㅂ irregular recovery (추워요 -> 춥다)
      if (stem.endsWith("워") || stem.endsWith("웠") || stem.endsWith("우")) {
        const prev = stem.slice(0, -1);
        const pd = prev ? decomposeSyllable(prev.slice(-1)) : null;
        if (pd && !pd.jong) {
          push(prev.slice(0, -1) + composeSyllable(pd.cho, pd.jung, "ㅂ")! + "다", end);
        }
      }
      // ㄷ irregular recovery (들어요 -> 듣다)
      const sd = decomposeSyllable(stem.slice(-1));
      if (sd?.jong === "ㄹ") {
        push(stem.slice(0, -1) + composeSyllable(sd.cho, sd.jung, "ㄷ")! + "다", end);
      }
    }
  }

  // 5. Contracted polite vowel stems (가요 -> 가다, 와요 -> 오다, 봐요 -> 보다, 마셔요 -> 마시다, 써요 -> 쓰다)
  if (clean.endsWith("요") && clean.length >= 2) {
    const stem = clean.slice(0, -1);
    push(stem + "다", "요");
    const d = decomposeSyllable(stem.slice(-1));
    if (d && !d.jong) {
      const head = stem.slice(0, -1);
      if (d.jung === "ㅘ") push(head + composeSyllable(d.cho, "ㅗ", "")! + "다", "아요");
      if (d.jung === "ㅝ") {
        push(head + composeSyllable(d.cho, "ㅜ", "")! + "다", "어요");
        if (head.length > 0) {
          const pd = decomposeSyllable(head.slice(-1));
          if (pd && !pd.jong) {
            push(head.slice(0, -1) + composeSyllable(pd.cho, pd.jung, "ㅂ")! + "다", "어요");
          }
        }
      }
      if (d.jung === "ㅕ") push(head + composeSyllable(d.cho, "ㅣ", "")! + "다", "어요");
      if (d.jung === "ㅓ" || d.jung === "ㅏ") {
        push(head + composeSyllable(d.cho, "ㅡ", "")! + "다", "어/아요");
      }
    }
  }

  return results;
}

export function formatConjugationSummary(base: string, irregular?: string | null) {
  const table = conjugateKorean(base, irregular);
  if (!table) return null;
  return {
    ...table,
    formalPronunciation: analyzePronunciation(table.formalPresent),
    politePronunciation: analyzePronunciation(table.politePresent),
  };
}
