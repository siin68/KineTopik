"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flag,
  Keyboard,
  SkipForward,
  Timer,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { SessionView } from "@/server/services/attempts";
import { labels, type Answer, type Feedback } from "./model";
import { api, notify } from "@/lib/client";
import { AudioButton } from "./audio";
import { PhoneticBadge } from "@/components/common";
import { appendJamo, backspaceJamo, mapQwertyToJamo } from "@/lib/korean/hangul";
import { Progress } from "@/components/ui/progress";

export function SessionPlayer({ initial }: { initial: SessionView }) {
  const router = useRouter();
  const [session, setSession] = useState(initial);
  const [cursor, setCursor] = useState(
    Math.min(initial.cursor, Math.max(0, initial.items.length - 1)),
  );
  const [choice, setChoice] = useState<string>("");
  const [orderPicked, setOrderPicked] = useState<string[]>([]);
  const [matchRight, setMatchRight] = useState<string[]>([]);
  const [typingVal, setTypingVal] = useState("");
  const [virtualIme, setVirtualIme] = useState(false);
  const [flags, setFlags] = useState<string[]>(initial.flags);
  const [busy, setBusy] = useState(false);
  const [leftSec, setLeftSec] = useState<number | null>(
    initial.deadline
      ? Math.max(0, Math.ceil((initial.deadline - initial.now) / 1000))
      : null,
  );

  const q = session.items[cursor];

  const syncQuestionInput = useCallback((nextQ: SessionView["items"][number] | undefined) => {
    let nextChoice = "";
    let nextOrder: string[] = [];
    let nextMatch: string[] = [];
    let nextTyping = "";
    if (nextQ?.selected && "value" in nextQ.selected) {
      if (typeof nextQ.selected.value === "string") {
        nextChoice = nextQ.selected.value;
        nextTyping = nextQ.selected.value;
      } else if (Array.isArray(nextQ.selected.value)) {
        if (nextQ.prompt.type === "order") nextOrder = nextQ.selected.value;
        if (nextQ.prompt.type === "match") nextMatch = nextQ.selected.value;
      }
    }
    setChoice(nextChoice);
    setOrderPicked(nextOrder);
    setMatchRight(nextMatch);
    setTypingVal(nextTyping);
  }, []);

  const finish = useCallback(async () => {
    setBusy(true);
    try {
      await api(`attempts/${session.id}/submit`, {
        requestId: crypto.randomUUID(),
      });
      router.push(`/session/${session.id}/result`);
    } catch (e) {
      notify(e);
      setBusy(false);
    }
  }, [router, session.id]);

  useEffect(() => {
    if (!session.deadline || session.done) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((session.deadline! - Date.now()) / 1000));
      setLeftSec(rem);
      if (rem === 0) {
        window.clearInterval(id);
        void finish();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [session.deadline, session.done, finish]);

  async function submitAnswer(ans: Answer) {
    if (!q || busy) return;
    setBusy(true);
    try {
      const fb = await api<Feedback | Record<string, never>>(
        `attempts/${session.id}/answers`,
        {
          requestId: crypto.randomUUID(),
          exerciseId: q.id,
          answer: ans,
        },
      );
      setSession((prev) => ({
        ...prev,
        items: prev.items.map((item, idx) =>
          idx === cursor
            ? {
                ...item,
                answered: true,
                selected: ans,
                feedback: "solution" in fb ? (fb as Feedback) : item.feedback,
              }
            : item,
        ),
      }));
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  async function goTo(nextIdx: number) {
    setCursor(nextIdx);
    syncQuestionInput(session.items[nextIdx]);
    void api(`attempts/${session.id}/progress`, { cursor: nextIdx, flags }, "PUT").catch(
      () => {},
    );
  }

  async function toggleFlag() {
    if (!q) return;
    const next = flags.includes(q.id)
      ? flags.filter((f) => f !== q.id)
      : [...flags, q.id];
    setFlags(next);
    void api(`attempts/${session.id}/progress`, { cursor, flags: next }, "PUT").catch(
      () => {},
    );
  }

  if (!q) return null;
  const p = q.prompt;
  const isExam = session.mode === "exam";
  const allAnswered = session.items.every((i) => i.answered);
  const doneCount = session.items.filter((i) => i.answered).length;

  function buildCurrentAnswer(): Answer | null {
    if (p.type === "typing") {
      return typingVal.trim() ? { type: "typing", value: typingVal.trim() } : null;
    }
    if (p.type === "order") {
      return orderPicked.length === p.options.length
        ? { type: "order", value: orderPicked }
        : null;
    }
    if (p.type === "match") {
      return matchRight.length === p.options.length
        ? { type: "match", value: matchRight }
        : null;
    }
    if (p.type === "stroke" || p.type === "speaking") {
      return { type: p.type, value: "ok" };
    }
    return choice ? { type: p.type, value: choice } : null;
  }

  const readyAnswer = buildCurrentAnswer();
  const locked = !isExam && !!q.feedback;

  return (
    <div className="focus">
      <header>
        <Link
          href={session.slug ? `/learn/${session.slug}` : "/exams"}
          className="icon"
          aria-label="Thoát phiên học"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="grow">
          <small>
            {session.title} · Câu {cursor + 1}/{session.items.length}
          </small>
          <Progress
            aria-label="Tiến độ phiên bài tập"
            value={(100 * doneCount) / Math.max(1, session.items.length)}
          />
        </div>
        {leftSec !== null && (
          <strong className="row" style={{ gap: 6 }}>
            <Timer size={18} /> {Math.floor(leftSec / 60)}:
            {String(leftSec % 60).padStart(2, "0")}
          </strong>
        )}
        <button
          type="button"
          className={flags.includes(q.id) ? "icon tint" : "icon"}
          aria-pressed={flags.includes(q.id)}
          aria-label="Đánh dấu xem lại câu này"
          onClick={toggleFlag}
        >
          <Flag size={18} />
        </button>
      </header>

      <main className="exercise stack">
        <div className="panel task stack">
          <div className="eyebrow">{labels[p.type]}</div>
          <h1>{p.question}</h1>
          {p.type === "audio" ? (
            <AudioButton text={p.audio} label="Nghe âm thanh" />
          ) : p.cue ? (
            <div className="stack" style={{ alignItems: "center", gap: 6 }}>
              <div
                lang="ko"
                style={{ fontSize: "clamp(1.5rem, 3.2vw, 2.3rem)", fontWeight: 700 }}
              >
                {p.cue}
              </div>
              {q.cuePronunciation && (
                <PhoneticBadge
                  written={p.cue}
                  pronounced={q.cuePronunciation}
                />
              )}
            </div>
          ) : null}
        </div>

        {/* Multiple choice types */}
        {(p.type === "meaning" ||
          p.type === "hangul" ||
          p.type === "pronunciation" ||
          p.type === "conjugation" ||
          p.type === "audio" ||
          p.type === "reading" ||
          p.type === "blank") && (
          <div className="answers">
            {p.options.map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                className="option"
                disabled={locked}
                aria-pressed={choice === opt.id}
                onClick={() => setChoice(opt.id)}
              >
                <span className="number">{idx + 1}</span>
                <span lang="ko">{opt.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Typing question with optional 2-Beolsik virtual IME */}
        {p.type === "typing" && (
          <div className="panel stack">
            <input
              type="text"
              disabled={locked}
              value={typingVal}
              onChange={(e) => {
                if (!virtualIme) setTypingVal(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                if (virtualIme && !e.ctrlKey && !e.metaKey && !e.altKey) {
                  if (e.key === "Backspace") {
                    e.preventDefault();
                    setTypingVal((v) => backspaceJamo(v));
                    return;
                  }
                  if (e.key.length === 1) {
                    const j = mapQwertyToJamo(e.key);
                    if (j) {
                      e.preventDefault();
                      setTypingVal((v) => appendJamo(v, j));
                    }
                  }
                }
              }}
              placeholder={
                virtualIme
                  ? "Đang bật 2-Beolsik: gõ phím QWERTY để ghép Hangul…"
                  : "Gõ từ tiếng Hàn bằng Hangul hoặc phiên âm Latin…"
              }
              aria-label="Nhập đáp án tiếng Hàn"
            />
            <button
              type="button"
              className="textlink"
              onClick={() => setVirtualIme((v) => !v)}
            >
              <Keyboard size={16} />{" "}
              {virtualIme
                ? "Tắt chế độ ghép 2-Beolsik tự động"
                : "Bật gõ Hangul 2-Beolsik trên phím QWERTY"}
            </button>
          </div>
        )}

        {/* SOV Order question */}
        {p.type === "order" && (
          <div className="panel stack">
            <div
              className="rail"
              style={{
                minHeight: 54,
                padding: 12,
                borderRadius: 12,
                background: "var(--paper)",
                border: "1px dashed var(--border)",
              }}
            >
              {orderPicked.length === 0 ? (
                <small>Nhấn các mảnh câu bên dưới theo đúng trật tự Chủ ngữ – Tân ngữ – Động từ (SOV)…</small>
              ) : (
                orderPicked.map((oid) => {
                  const opt = p.options.find((o) => o.id === oid);
                  return (
                    <button
                      key={oid}
                      type="button"
                      disabled={locked}
                      className="active"
                      onClick={() =>
                        setOrderPicked((prev) => prev.filter((x) => x !== oid))
                      }
                    >
                      <span lang="ko">{opt?.label}</span> ×
                    </button>
                  );
                })
              )}
            </div>
            <div className="rail">
              {p.options
                .filter((o) => !orderPicked.includes(o.id))
                .map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setOrderPicked((prev) => [...prev, opt.id])}
                  >
                    <span lang="ko">{opt.label}</span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Match 3 pairs */}
        {p.type === "match" && (
          <div className="panel stack">
            <small>Chọn lần lượt nghĩa tiếng Việt tương ứng với từng từ tiếng Hàn bên trái:</small>
            {p.left.map((item, rowIdx) => (
              <div className="between" key={item.id}>
                <strong lang="ko" style={{ fontSize: "1.2rem" }}>
                  {rowIdx + 1}. {item.label}
                </strong>
                <select
                  disabled={locked}
                  aria-label={`Chọn nghĩa cho ${item.label}`}
                  value={matchRight[rowIdx] ?? ""}
                  onChange={(e) => {
                    const next = [...matchRight];
                    next[rowIdx] = e.target.value;
                    setMatchRight(next);
                  }}
                >
                  <option value="">-- Chọn nghĩa --</option>
                  {p.options.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {q.feedback && (
          <div className={q.feedback.correct ? "good stack" : "bad stack"}>
            <h2 className="row" style={{ fontSize: "1.08rem" }}>
              {q.feedback.correct ? <Check size={20} /> : <X size={20} />}
              {q.feedback.correct
                ? "Chính xác!"
                : `Đáp án chuẩn: ${q.feedback.solution}`}
            </h2>
            <p style={{ color: "var(--foreground)" }}>{q.feedback.explanation}</p>
            {q.feedback.example && <small>{q.feedback.example}</small>}
          </div>
        )}
      </main>

      <footer className="between">
        {!locked ? (
          <button
            type="button"
            className="textlink"
            disabled={busy}
            onClick={() => void submitAnswer({ type: "skip" })}
          >
            <SkipForward size={16} /> Bỏ qua
          </button>
        ) : (
          <button
            type="button"
            className="btn outline"
            disabled={cursor === 0}
            onClick={() => void goTo(cursor - 1)}
          >
            Câu trước
          </button>
        )}

        <div className="row">
          {!locked ? (
            <button
              type="button"
              className="btn"
              disabled={busy || !readyAnswer}
              onClick={() => {
                if (readyAnswer) void submitAnswer(readyAnswer);
              }}
            >
              {isExam ? "Lưu câu trả lời" : "Kiểm tra"}
            </button>
          ) : cursor + 1 < session.items.length ? (
            <button
              type="button"
              className="btn"
              onClick={() => void goTo(cursor + 1)}
            >
              Câu tiếp theo <ArrowRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              disabled={busy || (!isExam && !allAnswered)}
              onClick={() => void finish()}
            >
              Nộp bài & Xem kết quả <ArrowRight size={18} />
            </button>
          )}
          {isExam && (
            <button
              type="button"
              className="btn alt"
              disabled={busy}
              onClick={() => {
                if (doneCount < session.items.length) {
                  toast.info("Đang nộp bài thi…");
                }
                void finish();
              }}
            >
              Nộp bài thi
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
