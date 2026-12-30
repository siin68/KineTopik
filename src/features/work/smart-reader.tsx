"use client";
import { useState } from "react";
import { BookOpen, Sparkles } from "lucide-react";
import { api, message } from "@/lib/client";
import type { ReaderAnalysis, ReaderToken } from "@/server/services/krdict";
import { AudioButton } from "@/features/lesson/audio";
import { PhoneticBadge } from "@/components/common";

type WordToken = Extract<ReaderToken, { kind: "word" }>;

const SAMPLES = [
  {
    label: "Chào hỏi & Biến âm",
    text: "안녕하세요, 저는 베트남에서 온 민수입니다. 한국어를 같이 공부하고 싶어요. 도와주셔서 정말 감사합니다!",
  },
  {
    label: "Email công sở Hàn",
    text: "팀장님, 주간 보고서를 이메일로 첨부해 드렸습니다. 확인 후 결재 부탁드립니다. 오늘도 수고하셨습니다.",
  },
  {
    label: "Thông báo xưởng EPS",
    text: "작업장에 들어가기 전에 안전모와 안전화를 꼭 착용하세요. 불량품이 나오면 바로 반장님께 보고해야 합니다.",
  },
];

export function SmartReader() {
  const [text, setText] = useState(SAMPLES[0].text);
  const [analysis, setAnalysis] = useState<ReaderAnalysis | null>(null);
  const [selected, setSelected] = useState<WordToken | null>(null);
  const [showPron, setShowPron] = useState(true);
  const [showEditor, setShowEditor] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function runAnalyze(sourceText = text) {
    const clean = sourceText.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError("");
    setSelected(null);
    try {
      const data = await api<ReaderAnalysis>("reader/analyze", { text: clean });
      setAnalysis(data);
      const firstWord = data.tokens.find((t): t is WordToken => t.kind === "word");
      setSelected(firstWord ?? null);
      setShowEditor(false);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel stack">
      <div className="between">
        <div>
          <h2 className="row">
            <BookOpen size={20} className="primary" /> Phòng Đọc Thông Minh (54k KRDICT + Tách đuôi tự động)
          </h2>
          <small>
            Dán tin nhắn KakaoTalk, email công ty Hàn hay đoạn đọc TOPIK — máy tự
            tách tiểu từ & đuôi động từ để tra nguyên thể, hiển thị biến âm [발음] và bảng chia đuôi!
          </small>
        </div>
        {analysis ? (
          <button
            type="button"
            className="textlink"
            onClick={() => setShowEditor(!showEditor)}
          >
            {showEditor ? "Ẩn ô dán" : "Dán đoạn khác"}
          </button>
        ) : (
          <span className="chip">
            <Sparkles size={15} /> Tự nhận diện nguyên thể
          </span>
        )}
      </div>

      {showEditor && (
        <>
          <div className="rail" role="group" aria-label="Đoạn văn mẫu">
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setText(s.text);
                  void runAnalyze(s.text);
                }}
              >
                Mẫu: {s.label}
              </button>
            ))}
          </div>
          <textarea
            rows={4}
            value={text}
            maxLength={1200}
            onChange={(e) => setText(e.target.value)}
            placeholder="Dán đoạn tiếng Hàn vào đây (tối đa 1.200 ký tự)…"
            aria-label="Đoạn tiếng Hàn cần phân tích"
          />
          <div className="between">
            <small>{text.length} / 1.200 ký tự</small>
            <button
              type="button"
              className="btn"
              disabled={busy || !text.trim()}
              onClick={() => void runAnalyze()}
            >
              {busy ? "Đang tách từ & phân tích biến âm…" : "Phân tích đoạn văn"}
            </button>
          </div>
        </>
      )}

      {error && <p role="alert">{error}</p>}

      {analysis && (
        <div className="stack">
          <div className="between">
            <div className="row" style={{ gap: 8 }}>
              <span className="chip">{analysis.stats.uniqueWords} từ gốc</span>
              <span className="level-pill">Sơ cấp: {analysis.stats.beginner}</span>
              <span className="level-pill">Trung cấp: {analysis.stats.intermediate}</span>
              {analysis.stats.advanced > 0 && (
                <span className="level-pill">Cao cấp: {analysis.stats.advanced}</span>
              )}
              <span className="phon-badge">
                {analysis.stats.soundChanges} từ có biến âm
              </span>
            </div>
            <label className="row" style={{ gap: 8, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={showPron}
                onChange={(e) => setShowPron(e.target.checked)}
              />
              Hiện biến âm [발음]
            </label>
          </div>

          <div className="split">
            <div
              className="panel"
              style={{
                background: "var(--paper)",
                lineHeight: 2.35,
                fontSize: "1.22rem",
              }}
            >
              {analysis.tokens.map((tok, i) => {
                if (tok.kind === "plain") return <span key={i}>{tok.text}</span>;
                const active = selected === tok;
                const hasShift = tok.pronounced !== tok.text;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelected(tok)}
                    style={{
                      display: "inline-flex",
                      flexDirection: "column",
                      alignItems: "center",
                      verticalAlign: "middle",
                      margin: "2px 3px",
                      padding: "4px 8px",
                      borderRadius: 10,
                      border: active
                        ? "2px solid var(--primary)"
                        : hasShift
                          ? "1px dashed var(--dancheong)"
                          : "1px solid transparent",
                      background: active ? "var(--tint)" : "transparent",
                      lineHeight: 1.25,
                    }}
                  >
                    {showPron && hasShift && (
                      <small
                        lang="ko"
                        style={{
                          fontSize: "0.7rem",
                          color: "var(--dancheong)",
                          fontWeight: 700,
                        }}
                      >
                        [{tok.pronounced}]
                      </small>
                    )}
                    <span lang="ko" style={{ fontWeight: active ? 700 : 500 }}>
                      {tok.text}
                    </span>
                  </button>
                );
              })}
            </div>

            {selected && (
              <aside className="panel stack" style={{ background: "var(--paper)" }}>
                <div className="between">
                  <div>
                    <div lang="ko" style={{ fontSize: "1.8rem", fontWeight: 700 }}>
                      {selected.text}
                    </div>
                    <div className="row" style={{ gap: 6, marginTop: 4 }}>
                      <strong>{selected.romanization}</strong>
                      <PhoneticBadge
                        written={selected.text}
                        pronounced={selected.pronounced}
                      />
                    </div>
                  </div>
                  <AudioButton text={selected.text} />
                </div>

                {selected.lemma !== selected.text && (
                  <div className="chip">
                    Nguyên thể: <strong lang="ko">{selected.lemma}</strong>
                    {selected.suffix ? ` + đuôi -${selected.suffix}` : ""}
                  </div>
                )}

                <div className="row" style={{ gap: 6 }}>
                  {selected.hanja && <span className="sino-pill">Hanja: {selected.hanja}</span>}
                  {selected.band && <span className="level-pill">{selected.band}</span>}
                  {selected.pos && <small>{selected.pos}</small>}
                </div>

                <p style={{ color: "var(--foreground)", fontWeight: 600, fontSize: "1.05rem" }}>
                  {selected.meaningVi}
                </p>
                {selected.defHint && <small>{selected.defHint}</small>}

                {selected.rules.length > 0 && (
                  <div className="stack" style={{ gap: 6 }}>
                    <strong>Quy tắc biến âm:</strong>
                    {selected.rules.map((r, i) => (
                      <small key={i}>
                        • <strong>{r.nameKo}</strong> ({r.nameVi}): {r.explainVi}
                      </small>
                    ))}
                  </div>
                )}

                {selected.conjugation && (
                  <div
                    style={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      padding: 12,
                      fontSize: "0.86rem",
                    }}
                  >
                    <strong>Chia nhanh ({selected.conjugation.base}):</strong>
                    <div>• Lịch sự: <span lang="ko">{selected.conjugation.politePresent}</span></div>
                    <div>• Trang trọng: <span lang="ko">{selected.conjugation.formalPresent}</span></div>
                    <div>• Quá khứ: <span lang="ko">{selected.conjugation.politePast}</span></div>
                  </div>
                )}
              </aside>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
