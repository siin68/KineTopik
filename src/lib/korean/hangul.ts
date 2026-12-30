// Core Hangul Unicode math, 40-Jamo reference data with stroke paths, and 2-Beolsik IME composer.

export const HANGUL_BASE = 0xac00;
export const HANGUL_END = 0xd7a3;

export const CHOSEONG = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
] as const;

export const JUNGSEONG = [
  "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ",
  "ㅙ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ",
] as const;

export const JONGSEONG = [
  "", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ",
  "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
] as const;

export type Choseong = (typeof CHOSEONG)[number];
export type Jungseong = (typeof JUNGSEONG)[number];
export type Jongseong = (typeof JONGSEONG)[number];

export type DecomposedSyllable = {
  cho: Choseong;
  jung: Jungseong;
  jong: Jongseong;
  choIdx: number;
  jungIdx: number;
  jongIdx: number;
};

export function isHangulSyllable(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return code >= HANGUL_BASE && code <= HANGUL_END;
}

export function isHangulChar(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return (
    (code >= HANGUL_BASE && code <= HANGUL_END) ||
    (code >= 0x3131 && code <= 0x3163) ||
    (code >= 0x1100 && code <= 0x11ff)
  );
}

export function hasHangul(text: string): boolean {
  return /[\uAC00-\uD7A3\u3131-\u3163]/.test(text);
}

export function decomposeSyllable(ch: string): DecomposedSyllable | null {
  if (!isHangulSyllable(ch)) return null;
  const offset = ch.charCodeAt(0) - HANGUL_BASE;
  const choIdx = Math.floor(offset / 588);
  const jungIdx = Math.floor((offset % 588) / 28);
  const jongIdx = offset % 28;
  return {
    cho: CHOSEONG[choIdx],
    jung: JUNGSEONG[jungIdx],
    jong: JONGSEONG[jongIdx],
    choIdx,
    jungIdx,
    jongIdx,
  };
}

export function composeSyllable(
  cho: string,
  jung: string,
  jong = "",
): string | null {
  const choIdx = (CHOSEONG as readonly string[]).indexOf(cho);
  const jungIdx = (JUNGSEONG as readonly string[]).indexOf(jung);
  const jongIdx = (JONGSEONG as readonly string[]).indexOf(jong);
  if (choIdx < 0 || jungIdx < 0 || jongIdx < 0) return null;
  return String.fromCharCode(HANGUL_BASE + choIdx * 588 + jungIdx * 28 + jongIdx);
}

export const COMPOUND_VOWELS: Record<string, Jungseong> = {
  "ㅗㅏ": "ㅘ",
  "ㅗㅐ": "ㅙ",
  "ㅗㅣ": "ㅚ",
  "ㅜㅓ": "ㅝ",
  "ㅜㅔ": "ㅞ",
  "ㅜㅣ": "ㅟ",
  "ㅡㅣ": "ㅢ",
};

export const SPLIT_COMPOUND_VOWEL: Record<string, [Jungseong, Jungseong]> = {
  "ㅘ": ["ㅗ", "ㅏ"],
  "ㅙ": ["ㅗ", "ㅐ"],
  "ㅚ": ["ㅗ", "ㅣ"],
  "ㅝ": ["ㅜ", "ㅓ"],
  "ㅞ": ["ㅜ", "ㅔ"],
  "ㅟ": ["ㅜ", "ㅣ"],
  "ㅢ": ["ㅡ", "ㅣ"],
};

export const COMPOUND_BATCHIM: Record<string, Jongseong> = {
  "ㄱㅅ": "ㄳ",
  "ㄴㅈ": "ㄵ",
  "ㄴㅎ": "ㄶ",
  "ㄹㄱ": "ㄺ",
  "ㄹㅁ": "ㄻ",
  "ㄹㅂ": "ㄼ",
  "ㄹㅅ": "ㄽ",
  "ㄹㅌ": "ㄾ",
  "ㄹㅍ": "ㄿ",
  "ㄹㅎ": "ㅀ",
  "ㅂㅅ": "ㅄ",
};

export const SPLIT_COMPOUND_BATCHIM: Record<string, [Jongseong, Choseong]> = {
  "ㄳ": ["ㄱ", "ㅅ"],
  "ㄵ": ["ㄴ", "ㅈ"],
  "ㄶ": ["ㄴ", "ㅎ"],
  "ㄺ": ["ㄹ", "ㄱ"],
  "ㄻ": ["ㄹ", "ㅁ"],
  "ㄼ": ["ㄹ", "ㅂ"],
  "ㄽ": ["ㄹ", "ㅅ"],
  "ㄾ": ["ㄹ", "ㅌ"],
  "ㄿ": ["ㄹ", "ㅍ"],
  "ㅀ": ["ㄹ", "ㅎ"],
  "ㅄ": ["ㅂ", "ㅅ"],
};

export function disassembleToJamo(text: string): string[] {
  const out: string[] = [];
  for (const ch of text) {
    const d = decomposeSyllable(ch);
    if (!d) {
      out.push(ch);
      continue;
    }
    out.push(d.cho);
    const sv = SPLIT_COMPOUND_VOWEL[d.jung];
    if (sv) out.push(sv[0], sv[1]);
    else out.push(d.jung);
    if (d.jong) {
      const sb = SPLIT_COMPOUND_BATCHIM[d.jong];
      if (sb) out.push(sb[0], sb[1]);
      else out.push(d.jong);
    }
  }
  return out;
}

export function extractUniqueJamo(text: string): string[] {
  const set = new Set<string>();
  const known = new Set(JAMO_LIST.map((j) => j.symbol));
  for (const ch of text) {
    const d = decomposeSyllable(ch);
    if (d) {
      if (known.has(d.cho)) set.add(d.cho);
      if (known.has(d.jung)) set.add(d.jung);
      if (d.jong) {
        const sb = SPLIT_COMPOUND_BATCHIM[d.jong];
        if (sb) {
          if (known.has(sb[0])) set.add(sb[0]);
          if (known.has(sb[1])) set.add(sb[1]);
        } else if (known.has(d.jong)) {
          set.add(d.jong);
        }
      }
    } else if (known.has(ch)) {
      set.add(ch);
    }
  }
  return [...set];
}

// 2-Beolsik Korean keyboard layout (standard KS X 5002).
export const TWOBEOLSIK_LOWER: Record<string, string> = {
  q: "ㅂ", w: "ㅈ", e: "ㄷ", r: "ㄱ", t: "ㅅ",
  y: "ㅛ", u: "ㅕ", i: "ㅑ", o: "ㅐ", p: "ㅔ",
  a: "ㅁ", s: "ㄴ", d: "ㅇ", f: "ㄹ", g: "ㅎ",
  h: "ㅗ", j: "ㅓ", k: "ㅏ", l: "ㅣ",
  z: "ㅋ", x: "ㅌ", c: "ㅊ", v: "ㅍ",
  b: "ㅠ", n: "ㅜ", m: "ㅡ",
};

export const TWOBEOLSIK_UPPER: Record<string, string> = {
  Q: "ㅃ", W: "ㅉ", E: "ㄸ", R: "ㄲ", T: "ㅆ",
  O: "ㅒ", P: "ㅖ",
};

export function isConsonantJamo(ch: string): boolean {
  return (CHOSEONG as readonly string[]).includes(ch);
}

export function isVowelJamo(ch: string): boolean {
  return (JUNGSEONG as readonly string[]).includes(ch);
}

// Append one Jamo (from virtual 2-Beolsik keyboard or mapped Latin key) with authentic Hangul composition.
export function appendJamo(current: string, jamo: string): string {
  if (!isConsonantJamo(jamo) && !isVowelJamo(jamo)) {
    return current + jamo;
  }
  if (!current) return jamo;
  const last = current.slice(-1);
  const head = current.slice(0, -1);

  if (isVowelJamo(jamo)) {
    // 1) Last is bare consonant -> compose CV
    if (isConsonantJamo(last)) {
      const syl = composeSyllable(last, jamo);
      return syl ? head + syl : current + jamo;
    }
    // 2) Last is bare vowel -> combine compound vowel if valid
    if (isVowelJamo(last)) {
      const combined = COMPOUND_VOWELS[last + jamo];
      return combined ? head + combined : current + jamo;
    }
    // 3) Last is Hangul syllable
    const d = decomposeSyllable(last);
    if (d) {
      if (!d.jong) {
        const combined = COMPOUND_VOWELS[d.jung + jamo];
        if (combined) {
          const syl = composeSyllable(d.cho, combined);
          if (syl) return head + syl;
        }
        return current + jamo;
      }
      // Split final batchim into next syllable's initial (연음/re-syllabification while typing!)
      const split = SPLIT_COMPOUND_BATCHIM[d.jong];
      if (split) {
        const first = composeSyllable(d.cho, d.jung, split[0]);
        const second = composeSyllable(split[1], jamo);
        if (first && second) return head + first + second;
      } else if (isConsonantJamo(d.jong)) {
        const first = composeSyllable(d.cho, d.jung, "");
        const second = composeSyllable(d.jong, jamo);
        if (first && second) return head + first + second;
      }
    }
    return current + jamo;
  }

  // Incoming consonant
  const d = decomposeSyllable(last);
  if (d) {
    if (!d.jong) {
      if ((JONGSEONG as readonly string[]).includes(jamo)) {
        const syl = composeSyllable(d.cho, d.jung, jamo);
        if (syl) return head + syl;
      }
    } else {
      const combined = COMPOUND_BATCHIM[d.jong + jamo];
      if (combined) {
        const syl = composeSyllable(d.cho, d.jung, combined);
        if (syl) return head + syl;
      }
    }
  }
  return current + jamo;
}

// Backspace one Jamo step from the end of a Hangul string (authentic Korean IME backspace).
export function backspaceJamo(current: string): string {
  if (!current) return "";
  const last = current.slice(-1);
  const head = current.slice(0, -1);
  const d = decomposeSyllable(last);
  if (!d) return head;
  if (d.jong) {
    const split = SPLIT_COMPOUND_BATCHIM[d.jong];
    if (split) {
      return head + (composeSyllable(d.cho, d.jung, split[0]) ?? "");
    }
    return head + (composeSyllable(d.cho, d.jung, "") ?? "");
  }
  const sv = SPLIT_COMPOUND_VOWEL[d.jung];
  if (sv) {
    return head + (composeSyllable(d.cho, sv[0], "") ?? "");
  }
  return head + d.cho;
}

export function mapQwertyToJamo(key: string): string | null {
  if (key in TWOBEOLSIK_UPPER) return TWOBEOLSIK_UPPER[key];
  const lower = key.toLowerCase();
  if (lower in TWOBEOLSIK_LOWER) return TWOBEOLSIK_LOWER[lower];
  return null;
}

export type JamoCategory =
  | "consonant-basic"
  | "consonant-tense"
  | "vowel-basic"
  | "vowel-compound";

export type StrokePath = [number, number][];

export type JamoInfo = {
  symbol: string;
  nameKo: string;
  roman: string;
  ipa: string;
  category: JamoCategory;
  strokeCount: number;
  strokes: StrokePath[];
  mnemonicVi: string;
  batchimSound: string | null;
  sampleSyllable: string;
};

// All 40 modern Hangul Jamo with standard stroke paths (0..100 coordinate space)
// and Vietnamese articulatory mnemonics (based on Hunminjeongeum principles).
export const JAMO_LIST: JamoInfo[] = [
  // 14 Basic Consonants
  {
    symbol: "ㄱ", nameKo: "기역 (giyeok)", roman: "g / k", ipa: "[k / ɡ]",
    category: "consonant-basic", strokeCount: 1,
    strokes: [[[22, 24], [78, 24], [78, 78]]],
    mnemonicVi: "Mô phỏng gốc lưỡi chạm ngạc mềm. Đầu từ đọc nhẹ giữa k và g, giữa hai nguyên âm đọc như g; cuối âm tiết đọc như c/k tắt hơi.",
    batchimSound: "ㄱ [k̚]", sampleSyllable: "가",
  },
  {
    symbol: "ㄴ", nameKo: "니은 (nieun)", roman: "n", ipa: "[n]",
    category: "consonant-basic", strokeCount: 1,
    strokes: [[[24, 22], [24, 78], [78, 78]]],
    mnemonicVi: "Mô phỏng đầu lưỡi chạm lợi trên. Đọc giống chữ n tiếng Việt ở cả đầu và cuối âm tiết.",
    batchimSound: "ㄴ [n]", sampleSyllable: "나",
  },
  {
    symbol: "ㄷ", nameKo: "디귿 (digeut)", roman: "d / t", ipa: "[t / d]",
    category: "consonant-basic", strokeCount: 2,
    strokes: [[[24, 24], [76, 24]], [[24, 24], [24, 76], [78, 76]]],
    mnemonicVi: "Thêm nét trên chữ ㄴ. Đầu từ đọc giữa t và đ (không bật hơi), giữa từ đọc như đ; cuối âm tiết đọc như t tắt hơi.",
    batchimSound: "ㄷ [t̚]", sampleSyllable: "다",
  },
  {
    symbol: "ㄹ", nameKo: "리을 (rieul)", roman: "r / l", ipa: "[ɾ / l]",
    category: "consonant-basic", strokeCount: 3,
    strokes: [[[24, 22], [76, 22], [76, 50]], [[24, 50], [76, 50]], [[24, 50], [24, 78], [78, 78]]],
    mnemonicVi: "Đầu âm tiết đọc như r vỗ nhẹ (lưỡi chạm nhanh vòm miệng); làm Batchim cuối âm tiết đọc như l uốn lưỡi.",
    batchimSound: "ㄹ [l]", sampleSyllable: "라",
  },
  {
    symbol: "ㅁ", nameKo: "미음 (mieum)", roman: "m", ipa: "[m]",
    category: "consonant-basic", strokeCount: 3,
    strokes: [[[24, 24], [24, 76]], [[24, 24], [76, 24], [76, 76]], [[24, 76], [76, 76]]],
    mnemonicVi: "Hình vuông mô phỏng đôi môi khép lại. Đọc giống chữ m tiếng Việt.",
    batchimSound: "ㅁ [m]", sampleSyllable: "마",
  },
  {
    symbol: "ㅂ", nameKo: "비읍 (bieup)", roman: "b / p", ipa: "[p / b]",
    category: "consonant-basic", strokeCount: 4,
    strokes: [[[24, 20], [24, 78]], [[76, 20], [76, 78]], [[24, 48], [76, 48]], [[24, 78], [76, 78]]],
    mnemonicVi: "Hình chiếc cốc/đôi môi mở. Đầu từ đọc nhẹ giữa p và b, giữa từ đọc như b; cuối âm tiết khép môi như p.",
    batchimSound: "ㅂ [p̚]", sampleSyllable: "바",
  },
  {
    symbol: "ㅅ", nameKo: "시옷 (siot)", roman: "s / sh", ipa: "[s / ɕ]",
    category: "consonant-basic", strokeCount: 2,
    strokes: [[[52, 20], [22, 80]], [[46, 44], [78, 80]]],
    mnemonicVi: "Mô phỏng chiếc răng. Đọc như x/s nhẹ; trước ㅣ/ㅑ/ㅕ/ㅛ/ㅠ đọc mềm gần 'sh'. Làm Batchim rút gọn thành âm ㄷ [t̚].",
    batchimSound: "ㄷ [t̚]", sampleSyllable: "사",
  },
  {
    symbol: "ㅇ", nameKo: "이응 (ieung)", roman: "— / ng", ipa: "[∅ / ŋ]",
    category: "consonant-basic", strokeCount: 1,
    strokes: [[[50, 22], [72, 32], [78, 50], [72, 68], [50, 78], [28, 68], [22, 50], [28, 32], [50, 22]]],
    mnemonicVi: "Hình cuống họng tròn. Đứng đầu âm tiết là âm câm (giữ chỗ cho nguyên âm); làm Batchim đọc như ng tiếng Việt.",
    batchimSound: "ㅇ [ŋ]", sampleSyllable: "아",
  },
  {
    symbol: "ㅈ", nameKo: "지읒 (jieut)", roman: "j", ipa: "[tɕ / dʑ]",
    category: "consonant-basic", strokeCount: 3,
    strokes: [[[22, 26], [78, 26]], [[50, 26], [24, 78]], [[48, 48], [78, 78]]],
    mnemonicVi: "Đọc gần giống ch nhẹ không bật hơi (đầu từ) hoặc gi/d (giữa từ). Làm Batchim rút gọn thành ㄷ [t̚].",
    batchimSound: "ㄷ [t̚]", sampleSyllable: "자",
  },
  {
    symbol: "ㅊ", nameKo: "치읓 (chieut)", roman: "ch", ipa: "[tɕʰ]",
    category: "consonant-basic", strokeCount: 4,
    strokes: [[[40, 14], [60, 14]], [[22, 32], [78, 32]], [[50, 32], [24, 82]], [[48, 52], [78, 82]]],
    mnemonicVi: "Âm bật hơi của ㅈ (có thêm nét mũ ở trên). Đẩy mạnh luồng hơi như 'ch' bật gió! Batchim rút gọn thành ㄷ [t̚].",
    batchimSound: "ㄷ [t̚]", sampleSyllable: "차",
  },
  {
    symbol: "ㅋ", nameKo: "키읔 (kieuk)", roman: "k", ipa: "[kʰ]",
    category: "consonant-basic", strokeCount: 2,
    strokes: [[[22, 24], [78, 24], [78, 78]], [[24, 52], [76, 52]]],
    mnemonicVi: "Âm bật hơi của ㄱ. Bật mạnh hơi từ cuống họng như 'kh' nhưng sắc và gọn hơn. Batchim rút gọn thành ㄱ [k̚].",
    batchimSound: "ㄱ [k̚]", sampleSyllable: "카",
  },
  {
    symbol: "ㅌ", nameKo: "티읕 (tieut)", roman: "t", ipa: "[tʰ]",
    category: "consonant-basic", strokeCount: 3,
    strokes: [[[24, 24], [76, 24]], [[24, 50], [72, 50]], [[24, 24], [24, 78], [78, 78]]],
    mnemonicVi: "Âm bật hơi của ㄷ. Đọc gần như 'th' tiếng Việt bật mạnh hơi. Batchim rút gọn thành ㄷ [t̚].",
    batchimSound: "ㄷ [t̚]", sampleSyllable: "타",
  },
  {
    symbol: "ㅍ", nameKo: "피읖 (pieup)", roman: "p", ipa: "[pʰ]",
    category: "consonant-basic", strokeCount: 4,
    strokes: [[[22, 24], [78, 24]], [[36, 24], [36, 76]], [[64, 24], [64, 76]], [[22, 76], [78, 76]]],
    mnemonicVi: "Âm bật hơi của ㅂ. Mím môi rồi bật mạnh luồng hơi ra ngoài như 'p' tiếng Anh. Batchim rút gọn thành ㅂ [p̚].",
    batchimSound: "ㅂ [p̚]", sampleSyllable: "파",
  },
  {
    symbol: "ㅎ", nameKo: "히읗 (hieut)", roman: "h", ipa: "[h]",
    category: "consonant-basic", strokeCount: 3,
    strokes: [[[40, 16], [60, 16]], [[22, 34], [78, 34]], [[50, 48], [68, 56], [70, 68], [50, 82], [30, 68], [32, 56], [50, 48]]],
    mnemonicVi: "Đọc như chữ h tiếng Việt. Khi đứng giữa hai nguyên âm thường đọc rất nhẹ hoặc lược bỏ; gặp ㄱ/ㄷ/ㅂ/ㅈ sẽ biến thành âm bật hơi!",
    batchimSound: "ㄷ [t̚]", sampleSyllable: "하",
  },

  // 5 Tense / Double Consonants (쌍자음)
  {
    symbol: "ㄲ", nameKo: "쌍기역 (ssang-giyeok)", roman: "kk", ipa: "[k͈]",
    category: "consonant-tense", strokeCount: 2,
    strokes: [[[14, 26], [44, 26], [44, 76]], [[54, 26], [84, 26], [84, 76]]],
    mnemonicVi: "Âm căng của ㄱ: nén hơi ở thanh quản, không bật gió, đọc chắc và cao giọng hơn (gần như 'c' căng).",
    batchimSound: "ㄱ [k̚]", sampleSyllable: "까",
  },
  {
    symbol: "ㄸ", nameKo: "쌍디귿 (ssang-digeut)", roman: "tt", ipa: "[t͈]",
    category: "consonant-tense", strokeCount: 4,
    strokes: [[[14, 26], [44, 26]], [[14, 26], [14, 76], [44, 76]], [[54, 26], [84, 26]], [[54, 26], [54, 76], [84, 76]]],
    mnemonicVi: "Âm căng của ㄷ: tì đầu lưỡi chắc sau răng, bật dứt khoát không luồng gió (giống chữ 't' tiếng Việt). Không dùng làm Batchim.",
    batchimSound: null, sampleSyllable: "따",
  },
  {
    symbol: "ㅃ", nameKo: "쌍비읍 (ssang-bieup)", roman: "pp", ipa: "[p͈]",
    category: "consonant-tense", strokeCount: 8,
    strokes: [
      [[14, 24], [14, 76]], [[42, 24], [42, 76]], [[14, 50], [42, 50]], [[14, 76], [42, 76]],
      [[56, 24], [56, 76]], [[84, 24], [84, 76]], [[56, 50], [84, 50]], [[56, 76], [84, 76]],
    ],
    mnemonicVi: "Âm căng của ㅂ: mím môi chặt, bật căng không luồng gió. Không dùng làm Batchim.",
    batchimSound: null, sampleSyllable: "빠",
  },
  {
    symbol: "ㅆ", nameKo: "쌍시옷 (ssang-siot)", roman: "ss", ipa: "[s͈]",
    category: "consonant-tense", strokeCount: 4,
    strokes: [[[32, 22], [14, 78]], [[30, 48], [46, 78]], [[70, 22], [52, 78]], [[68, 48], [86, 78]]],
    mnemonicVi: "Âm căng của ㅅ: rít sắc và căng hơn 's' thường. Hay gặp trong đuôi quá khứ -았/었 (Batchim đọc như ㄷ [t̚]).",
    batchimSound: "ㄷ [t̚]", sampleSyllable: "싸",
  },
  {
    symbol: "ㅉ", nameKo: "쌍지읒 (ssang-jieut)", roman: "jj", ipa: "[tɕ͈]",
    category: "consonant-tense", strokeCount: 6,
    strokes: [
      [[14, 28], [44, 28]], [[30, 28], [14, 78]], [[28, 50], [46, 78]],
      [[54, 28], [84, 28]], [[70, 28], [54, 78]], [[68, 50], [86, 78]],
    ],
    mnemonicVi: "Âm căng của ㅈ: nén lưỡi rồi bật gọn, không gió (gần 'tr/ch' căng). Không dùng làm Batchim.",
    batchimSound: null, sampleSyllable: "짜",
  },

  // 10 Basic Vowels (기본 모음)
  {
    symbol: "ㅏ", nameKo: "아 (a)", roman: "a", ipa: "[a]",
    category: "vowel-basic", strokeCount: 2,
    strokes: [[[40, 16], [40, 84]], [[40, 50], [72, 50]]],
    mnemonicVi: "Nét ngắn hướng ra ngoài (phải). Nguyên âm dương sáng, đọc như 'a' tiếng Việt.",
    batchimSound: null, sampleSyllable: "아",
  },
  {
    symbol: "ㅑ", nameKo: "야 (ya)", roman: "ya", ipa: "[ja]",
    category: "vowel-basic", strokeCount: 3,
    strokes: [[[40, 16], [40, 84]], [[40, 38], [72, 38]], [[40, 62], [72, 62]]],
    mnemonicVi: "Thêm một nét ngang trên ㅏ thành y + a ('ya').",
    batchimSound: null, sampleSyllable: "야",
  },
  {
    symbol: "ㅓ", nameKo: "어 (eo)", roman: "eo", ipa: "[ʌ]",
    category: "vowel-basic", strokeCount: 2,
    strokes: [[[28, 50], [60, 50]], [[60, 16], [60, 84]]],
    mnemonicVi: "Nét ngắn hướng vào trong (trái). Mở miệng rộng dọc, không tròn môi — nằm giữa 'ơ' và 'o' mở.",
    batchimSound: null, sampleSyllable: "어",
  },
  {
    symbol: "ㅕ", nameKo: "여 (yeo)", roman: "yeo", ipa: "[jʌ]",
    category: "vowel-basic", strokeCount: 3,
    strokes: [[[28, 38], [60, 38]], [[28, 62], [60, 62]], [[60, 16], [60, 84]]],
    mnemonicVi: "Thêm một nét trên ㅓ thành y + eo ('yo/yơ' không tròn môi).",
    batchimSound: null, sampleSyllable: "여",
  },
  {
    symbol: "ㅗ", nameKo: "오 (o)", roman: "o", ipa: "[o]",
    category: "vowel-basic", strokeCount: 2,
    strokes: [[[50, 26], [50, 62]], [[16, 62], [84, 62]]],
    mnemonicVi: "Nét ngắn hướng lên trên. Chu tròn môi rõ như chữ 'ô' tiếng Việt — phân biệt rõ với ㅓ!",
    batchimSound: null, sampleSyllable: "오",
  },
  {
    symbol: "ㅛ", nameKo: "요 (yo)", roman: "yo", ipa: "[jo]",
    category: "vowel-basic", strokeCount: 3,
    strokes: [[[38, 26], [38, 62]], [[62, 26], [62, 62]], [[16, 62], [84, 62]]],
    mnemonicVi: "Thêm một nét trên ㅗ thành y + o ('yô' tròn môi). Hay gặp ở đuôi lịch sự -아요/어요.",
    batchimSound: null, sampleSyllable: "요",
  },
  {
    symbol: "ㅜ", nameKo: "우 (u)", roman: "u", ipa: "[u]",
    category: "vowel-basic", strokeCount: 2,
    strokes: [[[16, 38], [84, 38]], [[50, 38], [50, 76]]],
    mnemonicVi: "Nét ngắn hướng xuống dưới. Chu tròn môi đọc như 'u' tiếng Việt.",
    batchimSound: null, sampleSyllable: "우",
  },
  {
    symbol: "ㅠ", nameKo: "유 (yu)", roman: "yu", ipa: "[ju]",
    category: "vowel-basic", strokeCount: 3,
    strokes: [[[16, 38], [84, 38]], [[38, 38], [38, 76]], [[62, 38], [62, 76]]],
    mnemonicVi: "Thêm một nét trên ㅜ thành y + u ('yu' tròn môi).",
    batchimSound: null, sampleSyllable: "유",
  },
  {
    symbol: "ㅡ", nameKo: "으 (eu)", roman: "eu", ipa: "[ɯ]",
    category: "vowel-basic", strokeCount: 1,
    strokes: [[[16, 50], [84, 50]]],
    mnemonicVi: "Nét ngang tượng trưng cho Đất. Kéo khóe môi sang hai bên, không chu môi, đọc gần chữ 'ư' tiếng Việt.",
    batchimSound: null, sampleSyllable: "으",
  },
  {
    symbol: "ㅣ", nameKo: "이 (i)", roman: "i", ipa: "[i]",
    category: "vowel-basic", strokeCount: 1,
    strokes: [[[50, 16], [50, 84]]],
    mnemonicVi: "Nét đứng tượng trưng cho Người. Đọc như chữ 'i' tiếng Việt.",
    batchimSound: null, sampleSyllable: "이",
  },

  // 11 Compound Vowels (복합 모음)
  {
    symbol: "ㅐ", nameKo: "애 (ae)", roman: "ae", ipa: "[ɛ]",
    category: "vowel-compound", strokeCount: 3,
    strokes: [[[34, 16], [34, 84]], [[34, 50], [64, 50]], [[64, 16], [64, 84]]],
    mnemonicVi: "Ghép ㅏ + ㅣ. Trong tiếng Hàn hiện đại đọc giống 'e' mở (rất gần với ㅔ).",
    batchimSound: null, sampleSyllable: "애",
  },
  {
    symbol: "ㅔ", nameKo: "에 (e)", roman: "e", ipa: "[e]",
    category: "vowel-compound", strokeCount: 3,
    strokes: [[[22, 50], [48, 50]], [[48, 16], [48, 84]], [[72, 16], [72, 84]]],
    mnemonicVi: "Ghép ㅓ + ㅣ. Đọc như 'ê/e' khép hơn ㅐ một chút. Rất phổ biến trong tiểu từ 에/에서.",
    batchimSound: null, sampleSyllable: "에",
  },
  {
    symbol: "ㅒ", nameKo: "얘 (yae)", roman: "yae", ipa: "[jɛ]",
    category: "vowel-compound", strokeCount: 4,
    strokes: [[[34, 16], [34, 84]], [[34, 38], [64, 38]], [[34, 62], [64, 62]], [[64, 16], [64, 84]]],
    mnemonicVi: "Ghép ㅑ + ㅣ, đọc như 'ye'. Thường gặp trong 얘기 (câu chuyện).",
    batchimSound: null, sampleSyllable: "얘",
  },
  {
    symbol: "ㅖ", nameKo: "예 (ye)", roman: "ye", ipa: "[je]",
    category: "vowel-compound", strokeCount: 4,
    strokes: [[[22, 38], [48, 38]], [[22, 62], [48, 62]], [[48, 16], [48, 84]], [[72, 16], [72, 84]]],
    mnemonicVi: "Ghép ㅕ + ㅣ, đọc như 'yê' (sau phụ âm thường đọc ngắn gần 'ê', như 시계 [시게]).",
    batchimSound: null, sampleSyllable: "예",
  },
  {
    symbol: "ㅘ", nameKo: "와 (wa)", roman: "wa", ipa: "[wa]",
    category: "vowel-compound", strokeCount: 4,
    strokes: [[[34, 24], [34, 58]], [[14, 58], [54, 58]], [[66, 16], [66, 84]], [[66, 50], [88, 50]]],
    mnemonicVi: "Ghép ㅗ + ㅏ, đọc nhanh thành 'oa / wa' (như 사과 táo, 와요 đến).",
    batchimSound: null, sampleSyllable: "와",
  },
  {
    symbol: "ㅙ", nameKo: "왜 (wae)", roman: "wae", ipa: "[wɛ]",
    category: "vowel-compound", strokeCount: 5,
    strokes: [[[30, 24], [30, 58]], [[12, 58], [48, 58]], [[58, 16], [58, 84]], [[58, 50], [82, 50]], [[82, 16], [82, 84]]],
    mnemonicVi: "Ghép ㅗ + ㅐ, đọc như 'oe / we' (như 왜 tại sao).",
    batchimSound: null, sampleSyllable: "왜",
  },
  {
    symbol: "ㅚ", nameKo: "외 (oe)", roman: "oe", ipa: "[we / ø]",
    category: "vowel-compound", strokeCount: 3,
    strokes: [[[36, 24], [36, 58]], [[14, 58], [58, 58]], [[74, 16], [74, 84]]],
    mnemonicVi: "Ghép ㅗ + ㅣ. Tiếng Hàn hiện đại đọc giống 'we' (như 회사 công ty, 외국 nước ngoài).",
    batchimSound: null, sampleSyllable: "외",
  },
  {
    symbol: "ㅝ", nameKo: "워 (wo)", roman: "wo", ipa: "[wʌ]",
    category: "vowel-compound", strokeCount: 4,
    strokes: [[[14, 34], [56, 34]], [[35, 34], [35, 76]], [[54, 52], [74, 52]], [[74, 16], [74, 84]]],
    mnemonicVi: "Ghép ㅜ + ㅓ, đọc nhanh thành 'uơ / wo' (như 고마워 cảm ơn, 추워요 lạnh).",
    batchimSound: null, sampleSyllable: "워",
  },
  {
    symbol: "ㅞ", nameKo: "웨 (we)", roman: "we", ipa: "[we]",
    category: "vowel-compound", strokeCount: 5,
    strokes: [[[12, 34], [48, 34]], [[30, 34], [30, 76]], [[46, 52], [64, 52]], [[64, 16], [64, 84]], [[84, 16], [84, 84]]],
    mnemonicVi: "Ghép ㅜ + ㅔ, đọc như 'uê / we' (như 웨딩 tiệc cưới).",
    batchimSound: null, sampleSyllable: "웨",
  },
  {
    symbol: "ㅟ", nameKo: "위 (wi)", roman: "wi", ipa: "[wi]",
    category: "vowel-compound", strokeCount: 3,
    strokes: [[[14, 34], [58, 34]], [[36, 34], [36, 76]], [[76, 16], [76, 84]]],
    mnemonicVi: "Ghép ㅜ + ㅣ, đọc như 'uy / wi' (như 위 phía trên, 쉬다 nghỉ ngơi).",
    batchimSound: null, sampleSyllable: "위",
  },
  {
    symbol: "ㅢ", nameKo: "의 (ui)", roman: "ui", ipa: "[ɰi]",
    category: "vowel-compound", strokeCount: 2,
    strokes: [[[14, 56], [58, 56]], [[74, 16], [74, 84]]],
    mnemonicVi: "Ghép ㅡ + ㅣ. Đầu từ đọc 'ưi' (의사), giữa từ hay đọc thành 'i' (주의 [주이]), làm tiểu từ sở hữu hay đọc 'ê' (나의 [나에]).",
    batchimSound: null, sampleSyllable: "의",
  },
];

export const JAMO_BY_SYMBOL = new Map(JAMO_LIST.map((j) => [j.symbol, j]));
