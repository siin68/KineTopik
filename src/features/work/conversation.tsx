"use client";
import { useState } from "react";
import { ArrowRight, Check, MessagesSquare, RotateCcw } from "lucide-react";
import { toTurns, buildReplyOptions, type DialogueLine } from "@/lib/dialogue";
import { AudioButton } from "@/features/lesson/audio";
import { PhoneticBadge } from "@/components/common";

type DialogueLesson = {
  slug: string;
  title: string;
  track: string;
  examples: DialogueLine[];
};

type Scenario = {
  slug: string;
  group: number;
  situationVi: string;
  frameKo: string;
  framePron: string;
  frameRoman: string;
  hintVi: string;
  terms: string[];
};

export function ConversationStudio({
  lessons,
  scenarios,
}: {
  lessons: DialogueLesson[];
  scenarios: Scenario[];
}) {
  const [tab, setTab] = useState<"roleplay" | "scenarios">("roleplay");
  const [slug, setSlug] = useState(lessons[0]?.slug ?? "");
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [scenIdx, setScenIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const active = lessons.find((l) => l.slug === slug) ?? lessons[0];
  const turns = active ? toTurns(active.examples) : [];
  const allLines = lessons.flatMap((l) => l.examples);
  const currentTurn = turns[step];
  const replyChoices =
    currentTurn && currentTurn.speaker === "B"
      ? buildReplyOptions(currentTurn, allLines)
      : [];

  const scenario = scenarios[scenIdx % Math.max(1, scenarios.length)];

  return (
    <div className="stack">
      <div className="rail" role="tablist" aria-label="Chế độ giao tiếp">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "roleplay"}
          className={tab === "roleplay" ? "active" : ""}
          onClick={() => setTab("roleplay")}
        >
          <MessagesSquare size={16} /> Đóng vai hội thoại A/B ({lessons.length} bài)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "scenarios"}
          className={tab === "scenarios" ? "active" : ""}
          onClick={() => setTab("scenarios")}
        >
          {scenarios.length} Tình huống phản xạ thực chiến
        </button>
      </div>

      {tab === "roleplay" && active && (
        <section className="panel stack">
          <div className="between">
            <label className="grow">
              Chọn tình huống hội thoại
              <select
                value={active.slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setStep(0);
                  setPicked(null);
                }}
              >
                {lessons.map((l) => (
                  <option key={l.slug} value={l.slug}>
                    {l.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn outline"
              onClick={() => {
                setStep(0);
                setPicked(null);
              }}
            >
              <RotateCcw size={16} /> Bắt đầu lại
            </button>
          </div>

          <div className="stack" style={{ gap: 10 }}>
            {turns.slice(0, step + 1).map((t) => {
              const isUser = t.speaker === "B";
              const waiting = isUser && t.index === step && picked !== t.text;
              return (
                <div
                  key={t.index}
                  className="panel"
                  style={{
                    padding: 16,
                    background: isUser ? "var(--tint)" : "var(--paper)",
                    alignSelf: isUser ? "flex-end" : "flex-start",
                    maxWidth: "88%",
                  }}
                >
                  <div className="between" style={{ gap: 12 }}>
                    <div>
                      <small style={{ fontWeight: 700 }}>
                        {isUser ? "Vai của bạn (B)" : "Người Hàn (A)"}
                      </small>
                      {waiting ? (
                        <p style={{ color: "var(--foreground)" }}>
                          Chọn câu đáp phù hợp bên dưới cho ý: “{t.translationVi}”
                        </p>
                      ) : (
                        <>
                          <div lang="ko" style={{ fontSize: "1.18rem", fontWeight: 600 }}>
                            {t.text}
                          </div>
                          <div className="row" style={{ gap: 6, marginTop: 2 }}>
                            <PhoneticBadge
                              written={t.text}
                              pronounced={t.pronunciation}
                            />
                            <small>{t.romanization}</small>
                          </div>
                          <p>{t.translationVi}</p>
                        </>
                      )}
                    </div>
                    {!waiting && <AudioButton text={t.text} />}
                  </div>
                </div>
              );
            })}
          </div>

          {currentTurn && currentTurn.speaker === "A" && step + 1 < turns.length && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setStep((s) => s + 1);
                setPicked(null);
              }}
            >
              Đến lượt bạn trả lời <ArrowRight size={17} />
            </button>
          )}

          {currentTurn && currentTurn.speaker === "B" && picked !== currentTurn.text && (
            <div className="stack" style={{ gap: 10 }}>
              <strong>Chọn câu đáp bằng tiếng Hàn:</strong>
              {replyChoices.map((opt) => (
                <button
                  key={opt.text}
                  type="button"
                  className="option"
                  onClick={() => setPicked(opt.text)}
                  style={
                    picked === opt.text && opt.text !== currentTurn.text
                      ? { borderColor: "var(--dancheong)", background: "var(--dancheong-soft)" }
                      : undefined
                  }
                >
                  <div>
                    <div lang="ko" style={{ fontWeight: 600 }}>{opt.text}</div>
                    <small>{opt.romanization}</small>
                  </div>
                </button>
              ))}
            </div>
          )}

          {currentTurn &&
            currentTurn.speaker === "B" &&
            picked === currentTurn.text &&
            step + 1 < turns.length && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setStep((s) => s + 1);
                  setPicked(null);
                }}
              >
                <Check size={17} /> Chuẩn rồi · Tiếp tục hội thoại
              </button>
            )}
        </section>
      )}

      {tab === "scenarios" && scenario && (
        <section className="panel stack">
          <div className="between">
            <span className="chip">
              Tình huống {scenIdx + 1} / {scenarios.length}
            </span>
            <button
              type="button"
              className="btn alt"
              onClick={() => {
                setScenIdx((i) => (i + 1) % scenarios.length);
                setShowHint(false);
              }}
            >
              Tình huống tiếp theo <ArrowRight size={17} />
            </button>
          </div>
          <h2>{scenario.situationVi}</h2>
          <div className="row">
            {scenario.terms.map((t) => (
              <span key={t} className="level-pill" lang="ko">
                {t}
              </span>
            ))}
          </div>
          <p>
            Hãy tự nói thành tiếng một câu tiếng Hàn hoàn chỉnh dùng các từ gợi
            ý trên trước khi mở khung câu mẫu.
          </p>
          {showHint ? (
            <div className="panel stack" style={{ background: "var(--paper)" }}>
              <div className="between">
                <div>
                  <strong lang="ko" style={{ fontSize: "1.3rem" }}>
                    {scenario.frameKo}
                  </strong>
                  <small style={{ display: "block" }}>
                    [{scenario.framePron}] · {scenario.frameRoman}
                  </small>
                </div>
                <AudioButton text={scenario.terms[0] ?? scenario.frameKo} />
              </div>
              <p style={{ color: "var(--foreground)" }}>{scenario.hintVi}</p>
            </div>
          ) : (
            <button
              type="button"
              className="btn outline"
              onClick={() => setShowHint(true)}
            >
              Mở gợi ý khung câu
            </button>
          )}
        </section>
      )}
    </div>
  );
}
