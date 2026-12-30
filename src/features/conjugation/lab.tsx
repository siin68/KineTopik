"use client";
import { useState } from "react";
import { Check, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { conjugateKorean, type IrregularType } from "@/lib/korean/conjugation";
import { analyzePronunciation } from "@/lib/korean/phonology";
import { AudioButton } from "@/features/lesson/audio";
import { PhoneticBadge } from "@/components/common";

type SampleVerb = {
  base: string;
  meaningVi: string;
  irregular: IrregularType;
  badge: string;
};

const SAMPLE_VERBS: SampleVerb[] = [
  { base: "먹다", meaningVi: "ăn", irregular: "regular", badge: "Quy tắc (có Batchim)" },
  { base: "가다", meaningVi: "đi", irregular: "regular", badge: "Quy tắc (nguyên âm ㅏ)" },
  { base: "공부하다", meaningVi: "học tập", irregular: "하다", badge: "Đuôi 하다" },
  { base: "반갑다", meaningVi: "vui mừng", irregular: "ㅂ", badge: "Bất quy tắc ㅂ" },
  { base: "맵다", meaningVi: "cay", irregular: "ㅂ", badge: "Bất quy tắc ㅂ" },
  { base: "듣다", meaningVi: "nghe", irregular: "ㄷ", badge: "Bất quy tắc ㄷ" },
  { base: "모르다", meaningVi: "không biết", irregular: "르", badge: "Bất quy tắc 르" },
  { base: "아프다", meaningVi: "đau, ốm", irregular: "으", badge: "Bất quy tắc ㅡ" },
  { base: "만들다", meaningVi: "làm, chế tạo", irregular: "ㄹ", badge: "Bất quy tắc ㄹ" },
  { base: "그렇다", meaningVi: "như vậy", irregular: "ㅎ", badge: "Bất quy tắc ㅎ" },
];

export function ConjugationLab() {
  const [input, setInput] = useState("먹다");
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizMode, setQuizMode] = useState<"polite" | "formal" | "past">("polite");
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<null | { ok: boolean; expected: string; note: string }>(null);
  const [score, setScore] = useState({ ok: 0, total: 0 });

  const table = conjugateKorean(input);
  const quizVerb = SAMPLE_VERBS[quizIdx % SAMPLE_VERBS.length];
  const quizTable = conjugateKorean(quizVerb.base, quizVerb.irregular)!;
  const expectedQuiz =
    quizMode === "polite"
      ? quizTable.politePresent
      : quizMode === "formal"
        ? quizTable.formalPresent
        : quizTable.politePast;

  function checkQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!answer.trim()) return;
    const ok = answer.trim().normalize("NFC") === expectedQuiz.normalize("NFC");
    setChecked({ ok, expected: expectedQuiz, note: quizTable.ruleNoteVi });
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1 }));
  }

  function nextQuiz() {
    setQuizIdx((i) => (i + 1) % SAMPLE_VERBS.length);
    setAnswer("");
    setChecked(null);
  }

  return (
    <div className="stack">
      {/* 1. Live Verb/Adj Conjugator Matrix */}
      <section className="panel stack">
        <div className="between">
          <div>
            <h2 className="row">
              <SlidersHorizontal size={20} className="primary" /> Bảng chia động/tính từ & Kính ngữ tự động
            </h2>
            <small>
              Chọn từ mẫu hoặc nhập động/tính từ nguyên thể kết thúc bằng <strong lang="ko">다</strong> để xem 6 dạng chia chuẩn (bao gồm 7 nhóm bất quy tắc).
            </small>
          </div>
        </div>

        <div className="rail">
          {SAMPLE_VERBS.map((v) => (
            <button
              key={v.base}
              type="button"
              className={input === v.base ? "active" : ""}
              onClick={() => setInput(v.base)}
            >
              <span lang="ko">{v.base}</span> <small>· {v.meaningVi}</small>
            </button>
          ))}
        </div>

        <div className="row">
          <label className="grow">
            Nhập dạng nguyên thể (ví dụ: 가다, 먹다, 돕다, 듣다, 모르다, 바쁘다)
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ví dụ: 공부하다"
            />
          </label>
        </div>

        {table ? (
          <div className="stack">
            <div className="row">
              <span className="chip">Gốc thân từ: {table.stem}-</span>
              <span className="sino-pill">
                Nhóm: {table.irregular === "regular" ? "Quy tắc" : `Bất quy tắc / ${table.irregular}`}
              </span>
            </div>
            <p style={{ color: "var(--foreground)" }}>{table.ruleNoteVi}</p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Mức độ / Thì</th>
                    <th scope="col">Dạng chia</th>
                    <th scope="col">Phát âm [발음] & Ngữ cảnh dùng</th>
                    <th scope="col">Nghe</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Trang trọng (-습니다/ㅂ니다)", table.formalPresent, "Báo cáo sếp, phỏng vấn, nhà máy, thuyết trình"],
                    ["Lịch sự thân mật (-아요/어요)", table.politePresent, "Giao tiếp hàng ngày lịch sự thông dụng nhất"],
                    ["Quá khứ (-았/었어요)", table.politePast, "Kể lại sự việc đã xảy ra"],
                    ["Tương lai (-(으)ㄹ 거예요)", table.politeFuture, "Dự định, kế hoạch sắp tới"],
                    ["Kính ngữ chủ ngữ (-(으)세요)", table.honorific, "Nói về bố mẹ, cấp trên, khách hàng"],
                    ["Thân mật (반말)", table.casual, "Chỉ dùng với bạn bằng tuổi hoặc người nhỏ hơn"],
                  ].map(([lbl, form, usage]) => {
                    const p = analyzePronunciation(form);
                    return (
                      <tr key={lbl}>
                        <td><strong>{lbl}</strong></td>
                        <td>
                          <span lang="ko" style={{ fontSize: "1.18rem", fontWeight: 700 }}>
                            {form}
                          </span>
                        </td>
                        <td>
                          <div className="row" style={{ gap: 6 }}>
                            <PhoneticBadge written={form} pronounced={p.pronounced} />
                            <small>{p.romanization}</small>
                          </div>
                          <small>{usage}</small>
                        </td>
                        <td>
                          <AudioButton text={form.split(" ")[0]} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p>Hãy nhập từ kết thúc bằng <strong lang="ko">다</strong> (tối thiểu 2 âm tiết, ví dụ: 먹다, 공부하다).</p>
        )}
      </section>

      {/* 2. Interactive Conjugation Drill */}
      <section className="panel stack">
        <div className="between">
          <div>
            <h2>Bài tập chia đuôi nhanh</h2>
            <small>Luyện phản xạ chia đúng nguyên âm hài hòa và 7 nhóm bất quy tắc.</small>
          </div>
          <span className="chip">
            Đúng: {score.ok}/{score.total}
          </span>
        </div>

        <div className="rail" role="group" aria-label="Chọn dạng cần chia">
          {(
            [
              ["polite", "Lịch sự (-아요/어요)"],
              ["formal", "Trang trọng (-습니다/ㅂ니다)"],
              ["past", "Quá khứ (-았/었어요)"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              className={quizMode === m ? "active" : ""}
              aria-pressed={quizMode === m}
              onClick={() => {
                setQuizMode(m);
                setChecked(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={checkQuiz} className="panel stack" style={{ background: "var(--paper)" }}>
          <div className="between">
            <div>
              <span className="level-pill">{quizVerb.badge}</span>
              <h3 style={{ marginTop: 8 }}>
                Chia <span lang="ko" style={{ fontSize: "1.45rem" }}>{quizVerb.base}</span> ({quizVerb.meaningVi}) sang{" "}
                <strong>
                  {quizMode === "polite"
                    ? "-아요/어요"
                    : quizMode === "formal"
                      ? "-습니다/ㅂ니다"
                      : "-았/었어요"}
                </strong>
              </h3>
            </div>
            <AudioButton text={quizVerb.base} />
          </div>
          <div className="row">
            <input
              type="text"
              className="grow"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Gõ dạng đã chia bằng Hangul (ví dụ: 먹어요)…"
              aria-label="Đáp án chia động từ"
            />
            <button type="submit" className="btn" disabled={!!checked || !answer.trim()}>
              Kiểm tra
            </button>
          </div>

          {checked && (
            <div className={checked.ok ? "good stack" : "bad stack"} style={{ gap: 8 }}>
              <h2 className="row" style={{ fontSize: "1.05rem" }}>
                {checked.ok ? <Check size={20} /> : <X size={20} />}
                {checked.ok ? "Chính xác!" : `Đáp án chuẩn: ${checked.expected}`}
              </h2>
              <p style={{ color: "var(--foreground)" }}>{checked.note}</p>
              <div className="row">
                <AudioButton text={checked.expected} label="Nghe dạng chuẩn" />
                <button type="button" className="btn" onClick={nextQuiz}>
                  <RotateCcw size={16} /> Câu tiếp theo
                </button>
              </div>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
