import { randomUUID } from "node:crypto";
import type lessons from "../content/lessons.json";
import {
  prompt,
  keySchema,
  type Key,
  type Prompt,
} from "../src/features/lesson/model";
import { conjugateKorean } from "../src/lib/korean/conjugation";

type Lesson = (typeof lessons)[number];

export function questions(l: Lesson, ids: string[]) {
  const out: {
    position: number;
    type: string;
    promptJson: Prompt;
    answerJson: Key;
    explanation: string;
  }[] = [];

  function add(q: Prompt, k: Key, explanation: string) {
    out.push({
      position: out.length,
      type: q.type,
      promptJson: prompt.parse(q),
      answerJson: keySchema.parse(k),
      explanation,
    });
  }

  const words = l.words;
  const option = (label: string) => ({ id: randomUUID(), label });
  const show = (w: Lesson["words"][number]) =>
    `${w.hangul}${w.pronunciation !== w.hangul ? ` [${w.pronunciation}]` : ""} · ${w.romanization} · ${w.meaningVi}${w.sinoVi ? ` (Hán–Việt: ${w.sinoVi})` : ""}`;

  // 8 varied core recognition / Hangul / pronunciation / listening questions
  for (const [i, type] of (
    [
      "meaning",
      "hangul",
      "pronunciation",
      "audio",
      "meaning",
      "hangul",
      "pronunciation",
      "audio",
    ] as const
  ).entries()) {
    const w = words[i];
    const field =
      type === "hangul"
        ? "hangul"
        : type === "pronunciation"
          ? "romanization"
          : "meaningVi";
    const pool = words
      .filter((x, j) => j !== i && x[field] !== w[field])
      .sort((a, b) => Number(b.pos === w.pos) - Number(a.pos === w.pos));
    const labelsList = Array.from(
      new Set([
        type === "pronunciation" ? `[${w.pronunciation}] · ${w.romanization}` : w[field],
        ...pool.map((p) =>
          type === "pronunciation" ? `[${p.pronunciation}] · ${p.romanization}` : p[field],
        ),
      ]),
    ).slice(0, 4);
    const options = labelsList.map(option);
    const base = {
      cue:
        type === "audio" ? "" : type === "hangul" ? w.meaningVi : w.hangul,
      question:
        type === "audio"
          ? "Nghe phát âm tiếng Hàn và chọn nghĩa đúng"
          : type === "hangul"
            ? "Chọn từ tiếng Hàn tương ứng"
            : type === "pronunciation"
              ? "Chọn cách phát âm chuẩn [발음]"
              : "Chọn nghĩa tiếng Việt phù hợp",
      options,
      senseId: ids[i],
    };
    const sample = l.examples.find((e) => e.text.includes(w.hangul));
    add(
      type === "audio"
        ? { ...base, type, audio: w.hangul }
        : { ...base, type },
      {
        solutions: [options[0].id],
        display: options[0].label,
        example: sample
          ? `${sample.text} (${sample.translationVi})`
          : undefined,
      },
      show(w),
    );
  }

  // Question 9: Typing Hangul (accepts Hangul or standard Romanization!)
  const tail = words[8];
  add(
    {
      type: "typing",
      cue: `${tail.meaningVi}${tail.sinoVi ? ` · Hán–Việt: ${tail.sinoVi}` : ""}`,
      question: "Gõ từ tiếng Hàn bằng Hangul (hoặc phiên âm Latin)",
      senseId: ids[8],
    },
    {
      solutions: [tail.hangul, tail.romanization],
      display: `${tail.hangul} (${tail.romanization})`,
    },
    show(tail),
  );

  // Question 10: SOV Sentence Order
  const order = l.tokens.map(option);
  const orderSentence = l.examples[0];
  add(
    {
      type: "order",
      cue: orderSentence.translationVi,
      question: "Sắp xếp cụm từ đúng trật tự câu tiếng Hàn (SOV)",
      options: order,
    },
    {
      solutions: [order.map((o) => o.id)],
      display: l.tokens.join(" "),
      example: `[${orderSentence.pronunciation}] · ${orderSentence.romanization}`,
    },
    l.grammar,
  );

  // Question 11: Match 3 words to meanings
  const last = words.slice(-3);
  const match = last.map((x) => option(x.meaningVi));
  add(
    {
      type: "match",
      cue: "",
      question: "Ghép từng từ tiếng Hàn với nghĩa tiếng Việt",
      left: last.map((w) => option(w.hangul)),
      options: match,
    },
    {
      solutions: [match.map((m) => m.id)],
      display: last.map(show).join(" · "),
    },
    "So sánh từng từ, âm Hán–Việt và cách đọc thực tế.",
  );

  // Question 12: Korean-specific Conjugation OR Dialogue Reading OR Blank
  const verbWord = words.find(
    (w) => (w.pos === "Động từ" || w.pos === "Tính từ") && w.hangul.endsWith("다"),
  );
  const conj = verbWord ? conjugateKorean(verbWord.hangul, verbWord.irregular) : null;
  if (verbWord && conj) {
    const distractors = [
      conj.formalPresent,
      conj.politePast,
      conj.politeFuture,
      verbWord.hangul.slice(0, -1) + "요",
    ].filter((x) => x !== conj.politePresent);
    const conjOpts = Array.from(new Set([conj.politePresent, ...distractors]))
      .slice(0, 4)
      .map(option);
    add(
      {
        type: "conjugation",
        question: "Chia sang đuôi lịch sự thân mật (-아요 / -어요)",
        cue: `${verbWord.hangul} (${verbWord.meaningVi})`,
        options: conjOpts,
        senseId: ids[words.indexOf(verbWord)],
      },
      {
        solutions: [conjOpts[0].id],
        display: conj.politePresent,
        example: `Trang trọng: ${conj.formalPresent} · Quá khứ: ${conj.politePast}`,
      },
      conj.ruleNoteVi,
    );
  } else {
    const lines = l.examples.slice(0, 4);
    const opts = lines.map((x) => option(x.translationVi));
    add(
      {
        type: "reading",
        question: "Câu thứ hai trong hội thoại có nghĩa là gì?",
        cue: `${lines[0].text} ${lines[1].text}`,
        options: opts,
      },
      { solutions: [opts[1].id], display: opts[1].label },
      `[${lines[1].pronunciation}] · ${lines[1].romanization}`,
    );
  }

  return out;
}
