// Korean Standard Pronunciation Rules Engine (표준발음법) + Revised Romanization (로마자 표기법)
// Automatically computes phonetic Hangul [발음], rule explanations in Vietnamese, and Romanization.

import {
  CHOSEONG,
  composeSyllable,
  decomposeSyllable,
  isHangulSyllable,
  type Choseong,
  type Jongseong,
  type Jungseong,
} from "./hangul";

export type PhonologyRuleCode =
  | "palatalization"
  | "h-aspiration"
  | "h-weakening"
  | "liaison"
  | "nasalization"
  | "liquidization"
  | "tensification"
  | "double-batchim"
  | "batchim";

export type PhonologyRuleHit = {
  code: PhonologyRuleCode;
  nameKo: string;
  nameVi: string;
  from: string;
  to: string;
  explainVi: string;
};

export type PronunciationAnalysis = {
  written: string;
  pronounced: string;
  romanization: string;
  changed: boolean;
  rules: PhonologyRuleHit[];
};

// 7 representative coda sounds (받침 대표음)
const BATCHIM_REP: Record<string, Jongseong> = {
  "ㄱ": "ㄱ", "ㄲ": "ㄱ", "ㅋ": "ㄱ", "ㄳ": "ㄱ", "ㄺ": "ㄱ",
  "ㄴ": "ㄴ", "ㄵ": "ㄴ", "ㄶ": "ㄴ",
  "ㄷ": "ㄷ", "ㅌ": "ㄷ", "ㅅ": "ㄷ", "ㅆ": "ㄷ", "ㅈ": "ㄷ", "ㅊ": "ㄷ", "ㅎ": "ㄷ",
  "ㄹ": "ㄹ", "ㄼ": "ㄹ", "ㄽ": "ㄹ", "ㄾ": "ㄹ", "ㅀ": "ㄹ",
  "ㅁ": "ㅁ", "ㄻ": "ㅁ",
  "ㅂ": "ㅂ", "ㅍ": "ㅂ", "ㅄ": "ㅂ", "ㄿ": "ㅂ",
  "ㅇ": "ㅇ",
};

// Double batchim split when followed by a vowel (liaison)
const DOUBLE_LIAISON: Record<string, [Jongseong, Choseong]> = {
  "ㄳ": ["ㄱ", "ㅆ"],
  "ㄵ": ["ㄴ", "ㅈ"],
  "ㄶ": ["ㄴ", "ㅎ"],
  "ㄺ": ["ㄹ", "ㄱ"],
  "ㄻ": ["ㄹ", "ㅁ"],
  "ㄼ": ["ㄹ", "ㅂ"],
  "ㄽ": ["ㄹ", "ㅆ"],
  "ㄾ": ["ㄹ", "ㅌ"],
  "ㄿ": ["ㄹ", "ㅍ"],
  "ㅀ": ["ㄹ", "ㅎ"],
  "ㅄ": ["ㅂ", "ㅆ"],
};

const ASPIRATE_MAP: Partial<Record<string, Choseong>> = {
  "ㄱ": "ㅋ",
  "ㄷ": "ㅌ",
  "ㅂ": "ㅍ",
  "ㅈ": "ㅊ",
};

const TENSE_MAP: Partial<Record<Choseong, Choseong>> = {
  "ㄱ": "ㄲ",
  "ㄷ": "ㄸ",
  "ㅂ": "ㅃ",
  "ㅅ": "ㅆ",
  "ㅈ": "ㅉ",
};

const STOP_CODAS = new Set<string>(["ㄱ", "ㄷ", "ㅂ"]);
const NASAL_FROM_STOP: Record<string, Jongseong> = {
  "ㄱ": "ㅇ",
  "ㄷ": "ㄴ",
  "ㅂ": "ㅁ",
};

type Syl = { cho: Choseong; jung: Jungseong; jong: Jongseong };

const RULE_META: Record<PhonologyRuleCode, { nameKo: string; nameVi: string }> = {
  palatalization: { nameKo: "구개음화", nameVi: "Vòm hóa (ㄷ/ㅌ + 이 → 지/치)" },
  "h-aspiration": { nameKo: "거센소리되기", nameVi: "Bật hơi hóa (ㅎ + ㄱ/ㄷ/ㅂ/ㅈ)" },
  "h-weakening": { nameKo: "ㅎ 탈락", nameVi: "Lược bỏ phụ âm cuối ㅎ" },
  liaison: { nameKo: "연음화", nameVi: "Nối âm (Batchim + ㅇ)" },
  nasalization: { nameKo: "비음화", nameVi: "Mũi hóa (ㄱ/ㄷ/ㅂ + ㄴ/ㅁ)" },
  liquidization: { nameKo: "유음화", nameVi: "Nhũ âm hóa (ㄴ + ㄹ → ㄹ + ㄹ)" },
  tensification: { nameKo: "경음화", nameVi: "Căng âm hóa (ㄱ/ㄷ/ㅂ + phụ âm)" },
  "double-batchim": { nameKo: "겹받침 발음", nameVi: "Rút gọn phụ âm cuối kép" },
  batchim: { nameKo: "받침 대표음", nameVi: "7 âm đại diện Batchim" },
};

function renderSyl(s: Syl): string {
  return composeSyllable(s.cho, s.jung, s.jong) ?? "";
}

function addRule(
  rules: PhonologyRuleHit[],
  code: PhonologyRuleCode,
  from: string,
  to: string,
  explainVi: string,
) {
  if (from === to) return;
  if (rules.some((r) => r.code === code && r.from === from && r.to === to)) return;
  const meta = RULE_META[code];
  rules.push({ code, nameKo: meta.nameKo, nameVi: meta.nameVi, from, to, explainVi });
}

// Common lexical exceptions where standard pronunciation includes tensification or irregular batchim
const LEXICAL_OVERRIDES: Record<string, { pronounced: string; rule: PhonologyRuleHit }> = {
  "한국어": {
    pronounced: "한구거",
    rule: {
      code: "liaison",
      nameKo: "연음화",
      nameVi: "Nối âm (Batchim + ㅇ)",
      from: "국어",
      to: "구거",
      explainVi: "Phụ âm cuối ㄱ nối sang âm tiết 어 thành 구거.",
    },
  },
  "의사": {
    pronounced: "의사",
    rule: {
      code: "batchim",
      nameKo: "모음 발음",
      nameVi: "Nguyên âm đầu từ 의",
      from: "의",
      to: "의",
      explainVi: "의 đứng đầu từ phát âm đầy đủ [ưi].",
    },
  },
};

function processWordSegment(segment: string, rules: PhonologyRuleHit[]): string {
  const override = LEXICAL_OVERRIDES[segment];
  if (override) {
    if (override.pronounced !== segment) rules.push(override.rule);
    return override.pronounced;
  }

  const syls: Syl[] = [];
  for (const ch of segment) {
    const d = decomposeSyllable(ch);
    if (!d) return segment;
    syls.push({ cho: d.cho, jung: d.jung, jong: d.jong });
  }

  // Pass 1: Cross-syllable phonological transformations
  for (let i = 0; i < syls.length - 1; i++) {
    const cur = syls[i];
    const nxt = syls[i + 1];
    if (!cur.jong) continue;
    const beforePair = renderSyl(cur) + renderSyl(nxt);

    // 1. Palatalization (구개음화): ㄷ/ㅌ + 이/히 → 지/치
    if (
      (cur.jong === "ㄷ" || cur.jong === "ㅌ" || cur.jong === "ㄾ") &&
      nxt.cho === "ㅇ" &&
      (nxt.jung === "ㅣ" || nxt.jung === "ㅕ")
    ) {
      const targetCho: Choseong = cur.jong === "ㄷ" ? "ㅈ" : "ㅊ";
      cur.jong = cur.jong === "ㄾ" ? "ㄹ" : "";
      nxt.cho = targetCho;
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "palatalization",
        beforePair,
        afterPair,
        `Phụ âm cuối ${beforePair[0]} gặp nguyên âm 이 biến thành ${targetCho} (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }

    // 2. h-Aspiration (거센소리되기):
    // 2a) ㅎ/ㄶ/ㅀ + ㄱ/ㄷ/ㅂ/ㅈ -> ㅋ/ㅌ/ㅍ/ㅊ
    if (
      (cur.jong === "ㅎ" || cur.jong === "ㄶ" || cur.jong === "ㅀ") &&
      ASPIRATE_MAP[nxt.cho]
    ) {
      const asp = ASPIRATE_MAP[nxt.cho]!;
      cur.jong = cur.jong === "ㄶ" ? "ㄴ" : cur.jong === "ㅀ" ? "ㄹ" : "";
      nxt.cho = asp;
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "h-aspiration",
        beforePair,
        afterPair,
        `ㅎ kết hợp phụ âm sau thành âm bật hơi ${asp} (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }
    // 2b) ㄱ/ㄷ/ㅂ/ㅈ/ㄺ/ㄼ/ㄵ + ㅎ -> ㅋ/ㅌ/ㅍ/ㅊ
    const stopForH: Partial<Record<Jongseong, [Jongseong, Choseong]>> = {
      "ㄱ": ["", "ㅋ"],
      "ㄲ": ["", "ㅋ"],
      "ㅋ": ["", "ㅋ"],
      "ㄷ": ["", "ㅌ"],
      "ㅌ": ["", "ㅌ"],
      "ㅂ": ["", "ㅍ"],
      "ㅍ": ["", "ㅍ"],
      "ㅈ": ["", "ㅊ"],
      "ㅊ": ["", "ㅊ"],
      "ㄺ": ["ㄹ", "ㅋ"],
      "ㄼ": ["ㄹ", "ㅍ"],
      "ㄵ": ["ㄴ", "ㅊ"],
    };
    if (nxt.cho === "ㅎ" && stopForH[cur.jong]) {
      const [rem, asp] = stopForH[cur.jong]!;
      cur.jong = rem;
      nxt.cho = asp;
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "h-aspiration",
        beforePair,
        afterPair,
        `Phụ âm cuối gặp ㅎ hòa vào thành âm bật hơi ${asp} (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }

    // 3. h-Weakening (ㅎ 탈락): ㅎ/ㄶ/ㅀ + ㅇ(vowel) -> drop ㅎ
    if ((cur.jong === "ㅎ" || cur.jong === "ㄶ" || cur.jong === "ㅀ") && nxt.cho === "ㅇ") {
      if (cur.jong === "ㅎ") {
        cur.jong = "";
      } else if (cur.jong === "ㄶ") {
        cur.jong = "";
        nxt.cho = "ㄴ";
      } else {
        cur.jong = "";
        nxt.cho = "ㄹ";
      }
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "h-weakening",
        beforePair,
        afterPair,
        `ㅎ cuối âm tiết gặp nguyên âm phía sau sẽ lược bỏ (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }

    // 4. Liaison (연음화): Batchim (except ㅇ) + ㅇ(vowel)
    if (nxt.cho === "ㅇ" && cur.jong !== "ㅇ") {
      const dbl = DOUBLE_LIAISON[cur.jong];
      if (dbl) {
        cur.jong = dbl[0];
        nxt.cho = dbl[1];
      } else if ((CHOSEONG as readonly string[]).includes(cur.jong)) {
        nxt.cho = cur.jong as Choseong;
        cur.jong = "";
      }
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "liaison",
        beforePair,
        afterPair,
        `Phụ âm cuối nối trực tiếp sang âm tiết nguyên âm phía sau (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }

    // Reduce double/complex batchim to its 7-sound coda representative before consonant
    const rawJong = cur.jong;
    const isDouble = rawJong in DOUBLE_LIAISON;
    const rep = BATCHIM_REP[rawJong] ?? rawJong;
    if (rep !== rawJong) {
      cur.jong = rep;
      if (isDouble) {
        const afterStep = renderSyl(cur) + renderSyl(nxt);
        addRule(
          rules,
          "double-batchim",
          beforePair,
          afterStep,
          `Phụ âm cuối kép ${rawJong} rút gọn còn ${rep} trước phụ âm.`,
        );
      }
    }

    // 5. Liquidization (유음화): ㄴ + ㄹ -> ㄹ + ㄹ, or ㄹ + ㄴ -> ㄹ + ㄹ
    if ((cur.jong === "ㄴ" && nxt.cho === "ㄹ") || (cur.jong === "ㄹ" && nxt.cho === "ㄴ")) {
      cur.jong = "ㄹ";
      nxt.cho = "ㄹ";
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "liquidization",
        beforePair,
        afterPair,
        `ㄴ gặp ㄹ đồng hóa thành hai âm ㄹ lướt mềm (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }

    // 6. Nasalization (비음화):
    // 6a) Stop (ㄱ/ㄷ/ㅂ) + Nasal (ㄴ/ㅁ) -> ㅇ/ㄴ/ㅁ + ㄴ/ㅁ
    if (STOP_CODAS.has(cur.jong) && (nxt.cho === "ㄴ" || nxt.cho === "ㅁ")) {
      cur.jong = NASAL_FROM_STOP[cur.jong];
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "nasalization",
        beforePair,
        afterPair,
        `Âm tắc trước ${nxt.cho} chuyển thành âm mũi ${cur.jong} cho dễ phát âm (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }
    // 6b) Stop (ㄱ/ㄷ/ㅂ) + ㄹ -> ㅇ/ㄴ/ㅁ + ㄴ (e.g. 국립 -> 궁닙, 협력 -> 혐녁)
    if (STOP_CODAS.has(cur.jong) && nxt.cho === "ㄹ") {
      cur.jong = NASAL_FROM_STOP[cur.jong];
      nxt.cho = "ㄴ";
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "nasalization",
        beforePair,
        afterPair,
        `Âm tắc gặp ㄹ mũi hóa kép thành ${cur.jong} + ㄴ (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }
    // 6c) ㅁ/ㅇ + ㄹ -> ㅁ/ㅇ + ㄴ (e.g. 종로 -> 종노, 심리 -> 심니)
    if ((cur.jong === "ㅁ" || cur.jong === "ㅇ") && nxt.cho === "ㄹ") {
      nxt.cho = "ㄴ";
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "nasalization",
        beforePair,
        afterPair,
        `Sau âm mũi ${cur.jong}, ㄹ chuyển thành ㄴ (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }

    // 7. Tensification (경음화): Stop (ㄱ/ㄷ/ㅂ) + ㄱ/ㄷ/ㅂ/ㅅ/ㅈ -> tense
    if (STOP_CODAS.has(cur.jong) && TENSE_MAP[nxt.cho]) {
      const tense = TENSE_MAP[nxt.cho]!;
      nxt.cho = tense;
      const afterPair = renderSyl(cur) + renderSyl(nxt);
      addRule(
        rules,
        "tensification",
        beforePair,
        afterPair,
        `Sau phụ âm tắc ${cur.jong}, phụ âm đầu phía sau đọc căng thành ${tense} (${beforePair} → [${afterPair}]).`,
      );
      continue;
    }
  }

  // Pass 2: Neutralize final syllable's batchim (7-sound rule)
  const last = syls.at(-1);
  if (last && last.jong) {
    const before = renderSyl(last);
    const rep = BATCHIM_REP[last.jong] ?? last.jong;
    if (rep !== last.jong) {
      const isDouble = last.jong in DOUBLE_LIAISON;
      last.jong = rep;
      const after = renderSyl(last);
      addRule(
        rules,
        isDouble ? "double-batchim" : "batchim",
        before,
        after,
        `Cuối từ, phụ âm cuối phát âm theo đại diện ${rep} (${before} → [${after}]).`,
      );
    }
  }

  return syls.map(renderSyl).join("");
}

// Official NIKL Revised Romanization tables (국립국어원 로마자 표기법)
const ROMAN_CHO: Record<Choseong, string> = {
  "ㄱ": "g", "ㄲ": "kk", "ㄴ": "n", "ㄷ": "d", "ㄸ": "tt",
  "ㄹ": "r", "ㅁ": "m", "ㅂ": "b", "ㅃ": "pp", "ㅅ": "s",
  "ㅆ": "ss", "ㅇ": "", "ㅈ": "j", "ㅉ": "jj", "ㅊ": "ch",
  "ㅋ": "k", "ㅌ": "t", "ㅍ": "p", "ㅎ": "h",
};

const ROMAN_JUNG: Record<Jungseong, string> = {
  "ㅏ": "a", "ㅐ": "ae", "ㅑ": "ya", "ㅒ": "yae", "ㅓ": "eo",
  "ㅔ": "e", "ㅕ": "yeo", "ㅖ": "ye", "ㅗ": "o", "ㅘ": "wa",
  "ㅙ": "wae", "ㅚ": "oe", "ㅛ": "yo", "ㅜ": "u", "ㅝ": "wo",
  "ㅞ": "we", "ㅟ": "wi", "ㅠ": "yu", "ㅡ": "eu", "ㅢ": "ui", "ㅣ": "i",
};

const ROMAN_JONG: Record<Jongseong, string> = {
  "": "", "ㄱ": "k", "ㄲ": "k", "ㄳ": "k", "ㄴ": "n", "ㄵ": "n", "ㄶ": "n",
  "ㄷ": "t", "ㄹ": "l", "ㄺ": "k", "ㄻ": "m", "ㄼ": "l", "ㄽ": "l", "ㄾ": "l",
  "ㄿ": "p", "ㅀ": "l", "ㅁ": "m", "ㅂ": "p", "ㅄ": "p", "ㅅ": "t", "ㅆ": "t",
  "ㅇ": "ng", "ㅈ": "t", "ㅊ": "t", "ㅋ": "k", "ㅌ": "t", "ㅍ": "p", "ㅎ": "t",
};

export function romanizePronounced(pronouncedHangul: string): string {
  let out = "";
  const chars = [...pronouncedHangul];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const d = decomposeSyllable(ch);
    if (!d) {
      out += ch;
      continue;
    }
    const prev = i > 0 ? decomposeSyllable(chars[i - 1]) : null;
    // ㄹ between two ㄹ's is 'll'; collapse triple stops (k+kk -> kk, t+tt -> tt, p+pp -> pp)
    let choStr =
      d.cho === "ㄹ" && prev?.jong === "ㄹ" ? "l" : ROMAN_CHO[d.cho];
    if (
      (prev?.jong === "ㄱ" && d.cho === "ㄲ") ||
      (prev?.jong === "ㄷ" && d.cho === "ㄸ") ||
      (prev?.jong === "ㅂ" && d.cho === "ㅃ")
    ) {
      choStr = choStr.slice(1);
    }
    const jungStr = ROMAN_JUNG[d.jung];
    const jongStr = ROMAN_JONG[d.jong];
    // Disambiguate n + g -> n-g if needed, otherwise clean flow
    const sep = prev?.jong === "ㄴ" && d.cho === "ㄱ" ? "-" : "";
    out += sep + choStr + jungStr + jongStr;
  }
  return out;
}

export function analyzePronunciation(raw: string): PronunciationAnalysis {
  const written = raw.normalize("NFC");
  const rules: PhonologyRuleHit[] = [];
  // Split into contiguous Hangul syllable runs and non-Hangul delimiters
  let pronounced = "";
  let i = 0;
  const chars = [...written];
  while (i < chars.length) {
    if (!isHangulSyllable(chars[i])) {
      pronounced += chars[i];
      i++;
      continue;
    }
    let j = i;
    while (j < chars.length && isHangulSyllable(chars[j])) j++;
    const seg = chars.slice(i, j).join("");
    pronounced += processWordSegment(seg, rules);
    i = j;
  }
  const romanization = romanizePronounced(pronounced);
  return {
    written,
    pronounced,
    romanization,
    changed: pronounced !== written,
    rules,
  };
}

export function romanize(text: string): string {
  return analyzePronunciation(text).romanization;
}

export function normalizedRoman(text: string): string {
  return romanize(text)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
