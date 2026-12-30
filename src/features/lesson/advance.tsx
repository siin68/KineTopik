"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronsUp, RotateCcw, X } from "lucide-react";
import type { AdvancePage, AdvanceView } from "@/server/services/advance";
import { api, notify } from "@/lib/client";
import { PhoneticBadge } from "@/components/common";

export function AdvanceChallenge({ page }: { page: AdvancePage }) {
  const [round, setRound] = useState<AdvanceView | null>(page.round);
  const [busy, setBusy] = useState(false);

  async function start() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await api<AdvanceView>("me/advance", {
        action: "start",
        requestId: crypto.randomUUID(),
        slug: page.slug,
        revision: page.revision,
      });
      setRound(res);
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  async function answer(choice: number | null) {
    if (!round || busy) return;
    setBusy(true);
    try {
      const res = await api<AdvanceView>("me/advance", {
        action: "answer",
        requestId: crypto.randomUUID(),
        roundId: round.id,
        index: round.count,
        choice,
      });
      setRound(res);
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="focus">
      <header>
        <Link href="/learn?track=all" className="icon" aria-label="Quay lại lộ trình">
          <ArrowLeft size={20} />
        </Link>
        <div className="grow">
          <small>
            Học vượt · {page.title} → {page.next}
          </small>
        </div>
      </header>

      <main className="panel stack" style={{ background: "var(--paper)" }}>
        {!round && (
          <div className="stack">
            <div className="eyebrow">
              <span /> Kiểm tra vượt chặng
            </div>
            <h1>Vượt {page.title} để lên {page.next}</h1>
            <p>
              Bài kiểm tra tích lũy gồm <strong>{page.total}</strong> từ thuộc{" "}
              {page.lessonCount} bài. Không giới hạn thời gian — tối đa 2 lỗi (lỗi
              thứ 3 sẽ dừng lượt).
            </p>
            <button type="button" className="btn" disabled={busy} onClick={start}>
              <ChevronsUp size={18} /> Bắt đầu kiểm tra vượt chặng
            </button>
          </div>
        )}

        {round && round.status === "OPEN" && round.current && (
          <div className="stack">
            <div className="between">
              <span className="chip">
                Câu {round.count + 1} / {round.total}
              </span>
              <span className="phon-badge">Lỗi: {round.misses} / 3</span>
            </div>
            <div style={{ textAlign: "center", paddingBlock: 10 }}>
              <small>
                {round.current.kind === "hangul"
                  ? "Chọn từ Hangul đúng"
                  : round.current.kind === "romanization"
                    ? "Chọn phiên âm chuẩn"
                    : "Chọn nghĩa tiếng Việt đúng"}
              </small>
              <div lang="ko" style={{ fontSize: "2.1rem", fontWeight: 700, marginTop: 6 }}>
                {round.current.cue}
              </div>
              {round.current.cuePronunciation && (
                <PhoneticBadge
                  written={round.current.cue}
                  pronounced={round.current.cuePronunciation}
                />
              )}
            </div>
            <div className="answers">
              {round.current.choices.map((c, idx) => (
                <button
                  key={c}
                  type="button"
                  className="option"
                  disabled={busy}
                  onClick={() => void answer(idx)}
                >
                  <span className="number">{idx + 1}</span>
                  <span lang="ko">{c}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {round && round.status !== "OPEN" && (
          <div className="stack">
            <div className={round.status === "PASSED" ? "good stack" : "bad stack"}>
              <h2 className="row">
                {round.status === "PASSED" ? <Check size={22} /> : <X size={22} />}
                {round.status === "PASSED"
                  ? `Chúc mừng! Bạn đã vượt qua ${page.title}`
                  : "Chưa vượt qua (đạt 3 lỗi)"}
              </h2>
              <p style={{ color: "var(--foreground)" }}>
                {round.status === "PASSED"
                  ? `Bạn đã mở khóa trực tiếp ${page.next} (${page.nextTitle}).`
                  : "Hãy ôn lại các từ vừa sai rồi thử lại bất cứ lúc nào."}
              </p>
            </div>
            {round.mistakes.length > 0 && (
              <div className="stack" style={{ gap: 6 }}>
                <strong>Từ cần ôn lại:</strong>
                {round.mistakes.map((m) => (
                  <div key={m.id}>
                    <strong lang="ko">{m.hangul}</strong> [{m.pronunciation}] ·{" "}
                    {m.romanization} — {m.meaning}
                  </div>
                ))}
              </div>
            )}
            <div className="row">
              {round.status === "PASSED" ? (
                <Link href={`/learn/${page.target}`} className="btn">
                  Học ngay {page.nextTitle} <ArrowRight size={18} />
                </Link>
              ) : (
                <button type="button" className="btn" onClick={() => setRound(null)}>
                  <RotateCcw size={17} /> Thử lại
                </button>
              )}
              <Link href="/learn?track=all" className="btn outline">
                Về lộ trình
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
