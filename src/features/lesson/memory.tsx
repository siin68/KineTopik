"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Speech } from "lucide-react";
import { api, notify } from "@/lib/client";
import { AudioButton } from "./audio";
import { PhoneticBadge } from "@/components/common";

type MemoryWord = {
  id: string;
  hangul: string;
  pronunciation: string;
  romanization: string;
  meaningVi: string;
  sentence: string;
  sentencePron: string;
  sentenceRoman: string;
  translationVi: string;
};

export function MemorySession({
  slug,
  title,
  lessonVersionId,
  words,
}: {
  slug: string;
  title: string;
  lessonVersionId: string;
  words: MemoryWord[];
}) {
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState<"listen" | "recall" | "speak" | "done">("listen");
  const [guess, setGuess] = useState("");
  const [recallReqId, setRecallReqId] = useState("");
  const [recallOk, setRecallOk] = useState<boolean | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [busy, setBusy] = useState(false);

  const cur = words[idx];

  async function submitRecall(val: string | null) {
    if (!cur || busy) return;
    setBusy(true);
    const reqId = crypto.randomUUID();
    try {
      const res = await api<{ result: string }>("me/memory", {
        action: "recall",
        requestId: reqId,
        lessonVersionId,
        senseId: cur.id,
        guess: val,
      });
      setRecallReqId(reqId);
      setRecallOk(res.result === "correct");
      setStep("speak");
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  async function submitSpeak(rating: 1 | 2 | 3) {
    if (!cur || busy) return;
    setBusy(true);
    try {
      await api("me/memory", {
        action: "speak",
        requestId: crypto.randomUUID(),
        lessonVersionId,
        senseId: cur.id,
        recallRequestId: recallReqId,
        hint: hintUsed,
        rating,
      });
      if (idx + 1 < words.length) {
        setIdx((i) => i + 1);
        setStep("listen");
        setGuess("");
        setRecallOk(null);
        setHintUsed(false);
      } else {
        setStep("done");
      }
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  if (step === "done" || !cur) {
    return (
      <div className="narrow panel empty stack" style={{ marginTop: 40 }}>
        <Speech size={36} className="primary" />
        <h1>Hoàn thành “Nhớ từ, nói câu”!</h1>
        <p>
          Các thẻ nói (SAY) đã được đưa vào lịch FSRS để nhắc bạn tự nói lại đúng
          nhịp sắp quên.
        </p>
        <div className="row">
          <Link href={`/learn/${slug}`} className="btn">
            Về lại bài học
          </Link>
          <Link href="/review" className="btn alt">
            Mở Ôn thẻ FSRS
          </Link>
        </div>
      </div>
    );
  }

  const masked = cur.sentence.includes(cur.hangul)
    ? cur.sentence.replace(cur.hangul, "＿＿＿")
    : `＿＿＿ (${cur.sentence})`;

  return (
    <div className="focus">
      <header>
        <Link href={`/learn/${slug}`} className="icon" aria-label="Về bài học">
          <ArrowLeft size={20} />
        </Link>
        <div className="grow">
          <small>
            Nhớ từ, nói câu · {title} · Từ {idx + 1}/{words.length}
          </small>
        </div>
      </header>

      <main className="panel stack" style={{ background: "var(--paper)" }}>
        {step === "listen" && (
          <div className="stack" style={{ alignItems: "center", textAlign: "center" }}>
            <span className="chip">Bước 1/3 · Nghe từ trong ngữ cảnh</span>
            <div className="hangul" lang="ko">{cur.hangul}</div>
            <div className="row" style={{ justifyContent: "center" }}>
              <strong>{cur.romanization}</strong>
              <PhoneticBadge written={cur.hangul} pronounced={cur.pronunciation} />
            </div>
            <p style={{ color: "var(--foreground)", fontWeight: 600 }}>{cur.meaningVi}</p>
            <AudioButton text={cur.hangul} label="Nghe từ" />
            <div className="panel stack" style={{ width: "100%", textAlign: "left" }}>
              <div className="between">
                <div>
                  <div lang="ko" style={{ fontSize: "1.18rem", fontWeight: 600 }}>
                    {cur.sentence}
                  </div>
                  <small>[{cur.sentencePron}] · {cur.sentenceRoman}</small>
                  <p>{cur.translationVi}</p>
                </div>
                <AudioButton text={cur.sentence} />
              </div>
            </div>
            <button type="button" className="btn" onClick={() => setStep("recall")}>
              Chuyển sang Bước 2 · Nhớ từ <ArrowRight size={18} />
            </button>
          </div>
        )}

        {step === "recall" && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              void submitRecall(guess);
            }}
          >
            <span className="chip">Bước 2/3 · Điền từ còn thiếu</span>
            <div className="panel" style={{ background: "var(--tint)" }}>
              <div lang="ko" style={{ fontSize: "1.45rem", fontWeight: 700 }}>
                {masked}
              </div>
              <p>{cur.translationVi}</p>
            </div>
            <label>
              Từ có nghĩa là “{cur.meaningVi}”
              <input
                type="text"
                autoFocus
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Gõ chữ Hangul hoặc phiên âm Latin…"
              />
            </label>
            <div className="row">
              <button
                type="button"
                className="btn outline"
                disabled={busy}
                onClick={() => void submitRecall(null)}
              >
                Chưa nhớ
              </button>
              <button type="submit" className="btn" disabled={busy || !guess.trim()}>
                Kiểm tra
              </button>
            </div>
          </form>
        )}

        {step === "speak" && (
          <div className="stack">
            <span className="chip">Bước 3/3 · Tự nói thành câu</span>
            <div className={recallOk ? "good" : "bad"}>
              {recallOk ? (
                <span>
                  <Check size={16} style={{ display: "inline" }} /> Chính xác:{" "}
                  <strong lang="ko">{cur.hangul}</strong> [{cur.pronunciation}]
                </span>
              ) : (
                <span>
                  Đáp án: <strong lang="ko">{cur.hangul}</strong> [{cur.pronunciation}] ·{" "}
                  {cur.romanization}
                </span>
              )}
            </div>
            <h2 style={{ fontSize: "1.35rem" }}>“{cur.translationVi}”</h2>
            <p>Hãy thử tự nói thành tiếng cả câu tiếng Hàn trên, rồi đối chiếu mẫu:</p>
            {hintUsed ? (
              <div className="panel between">
                <div>
                  <div lang="ko" style={{ fontSize: "1.22rem", fontWeight: 700 }}>
                    {cur.sentence}
                  </div>
                  <small>[{cur.sentencePron}] · {cur.sentenceRoman}</small>
                </div>
                <AudioButton text={cur.sentence} />
              </div>
            ) : (
              <button
                type="button"
                className="btn outline"
                onClick={() => setHintUsed(true)}
              >
                Mở câu mẫu & nghe lại
              </button>
            )}
            <div className="row">
              <button type="button" className="btn outline" disabled={busy} onClick={() => void submitSpeak(1)}>
                Chưa nói được
              </button>
              <button type="button" className="btn alt" disabled={busy} onClick={() => void submitSpeak(2)}>
                Cần gợi ý
              </button>
              {!hintUsed && recallOk && (
                <button type="button" className="btn" disabled={busy} onClick={() => void submitSpeak(3)}>
                  Tự nói trôi chảy!
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
