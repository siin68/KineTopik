"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Flame,
  Keyboard,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { api, notify } from "@/lib/client";
import { appendJamo, backspaceJamo, mapQwertyToJamo } from "@/lib/korean/hangul";
import { AudioButton } from "@/features/lesson/audio";
import { HangulKeyboard } from "./keyboard";

type RoundState = {
  id: string;
  mode: "hangul" | "roman";
  seconds: number;
  score: number;
  streak: number;
  version: number;
  total: number;
  remainingMs: number;
  finished: boolean;
  setId: string | null;
  current: { id: string; meaningVi: string; syllables: number } | null;
  last: {
    hangul: string;
    pronunciation: string;
    romanization: string;
    meaningVi: string;
    correct: boolean;
    skipped: boolean;
    points: number;
    modeMismatch: boolean;
  } | null;
  results: {
    id: string;
    hangul: string;
    pronunciation: string;
    romanization: string;
    meaningVi: string;
    correct: boolean;
    skipped: boolean;
    points: number;
  }[];
};

type Lobby = {
  poolCount: number;
  active: RoundState | null;
  bests: { seconds: number; mode: string; score: number }[];
};

type StarterCard = {
  id: string;
  hangul: string;
  pronunciation: string;
  romanization: string;
  meaningVi: string;
};

export function JinjuTypingGame({
  initialLobby,
  initialSetId,
}: {
  initialLobby: Lobby;
  initialSetId?: string;
}) {
  const [lobby, setLobby] = useState(initialLobby);
  const [round, setRound] = useState<RoundState | null>(initialLobby.active);
  const [seconds, setSeconds] = useState<30 | 60 | 120>(60);
  const [mode, setMode] = useState<"hangul" | "roman">("hangul");
  const [guess, setGuess] = useState("");
  const [virtualIme, setVirtualIme] = useState(true);
  const [busy, setBusy] = useState(false);
  const [leftSec, setLeftSec] = useState(
    initialLobby.active ? Math.ceil(initialLobby.active.remainingMs / 1000) : 60,
  );
  const [starterCards, setStarterCards] = useState<StarterCard[] | null>(null);
  const [studyIdx, setStudyIdx] = useState(0);

  const activeRoundId = round && !round.finished ? round.id : null;
  const activeRemainingMs = round && !round.finished ? round.remainingMs : 0;

  useEffect(() => {
    if (!activeRoundId) return;
    const endAt = Date.now() + activeRemainingMs;
    const t = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setLeftSec(rem);
      if (rem === 0) {
        window.clearInterval(t);
        void api<RoundState>(`me/typing/${activeRoundId}`)
          .then(setRound)
          .catch(() => {});
      }
    }, 300);
    return () => window.clearInterval(t);
  }, [activeRoundId, activeRemainingMs]);

  async function startRound(setId = initialSetId) {
    if (busy) return;
    setBusy(true);
    try {
      const state = await api<RoundState>("me/typing", {
        action: "start",
        requestId: crypto.randomUUID(),
        seconds,
        mode,
        ...(setId ? { setId } : {}),
      });
      setRound(state);
      setLeftSec(Math.ceil(state.remainingMs / 1000));
      setGuess("");
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  async function sendAnswer(val: string | null) {
    if (!round || round.finished || busy) return;
    setBusy(true);
    try {
      const next = await api<RoundState>("me/typing", {
        action: "answer",
        requestId: crypto.randomUUID(),
        roundId: round.id,
        expectedVersion: round.version,
        guess: val,
      });
      setRound(next);
      setGuess("");
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  async function openStarter() {
    try {
      const list = await api<StarterCard[]>("me/typing/starter");
      setStarterCards(list);
      setStudyIdx(0);
    } catch (e) {
      notify(e);
    }
  }

  async function completeStarter() {
    if (!starterCards) return;
    try {
      await api("me/typing", {
        action: "study",
        requestId: crypto.randomUUID(),
        ids: starterCards.map((c) => c.id),
      });
      const refreshed = await api<Lobby>("me/typing");
      setLobby(refreshed);
      setStarterCards(null);
      toast.success("Đã mở khóa 5 từ đầu tiên! Bắt đầu thả hoa đăng nào.");
    } catch (e) {
      notify(e);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // IME-safe Enter check (Modern Web Guidance)
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (guess.trim()) void sendAnswer(guess);
      return;
    }
    if (round?.mode === "hangul" && virtualIme && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === "Backspace") {
        e.preventDefault();
        setGuess((prev) => backspaceJamo(prev));
        return;
      }
      if (e.key.length === 1) {
        const jamo = mapQwertyToJamo(e.key);
        if (jamo) {
          e.preventDefault();
          setGuess((prev) => appendJamo(prev, jamo));
        }
      }
    }
  }

  const best =
    lobby.bests.find((b) => b.seconds === seconds && b.mode === mode)?.score ?? 0;

  return (
    <div className="jinju-stage">
      <Image
        src="/jinju-lanterns.jpg"
        alt=""
        fill
        className="jinju-bg"
        priority
        sizes="100vw"
      />
      <header className="wrap between" style={{ paddingBlock: 18 }}>
        <Link href="/dashboard" className="btn outline" style={{ background: "rgba(11,23,46,0.78)", color: "#fff", borderColor: "rgba(255,255,255,0.22)" }}>
          <ArrowLeft size={18} /> Phòng học
        </Link>
        <div className="row">
          <span className="chip" style={{ background: "rgba(255,208,113,0.18)", color: "#ffd884" }}>
            Lễ hội Hoa đăng Jinju · 진주 유등
          </span>
          <Link href="/notebook" className="btn outline" style={{ background: "rgba(11,23,46,0.78)", color: "#fff", borderColor: "rgba(255,255,255,0.22)" }}>
            Chọn từ Sổ tay
          </Link>
        </div>
      </header>

      <main className="wrap" style={{ marginBlock: "auto", paddingBlock: 24, maxWidth: 680 }}>
        {starterCards ? (
          <div className="jinju-glass stack">
            <div className="between">
              <h2>Học nhanh 5 từ đầu tiên ({studyIdx + 1}/{starterCards.length})</h2>
              <button type="button" className="textlink" style={{ color: "#ffd884" }} onClick={() => setStarterCards(null)}>
                Đóng
              </button>
            </div>
            <div style={{ textAlign: "center", paddingBlock: 16 }}>
              <div style={{ fontSize: "2.8rem", fontWeight: 700 }} lang="ko">
                {starterCards[studyIdx].hangul}
              </div>
              <p style={{ fontSize: "1.05rem", color: "#ffd884" }}>
                [{starterCards[studyIdx].pronunciation}] · {starterCards[studyIdx].romanization}
              </p>
              <p style={{ fontSize: "1.18rem", color: "#fff", marginTop: 8 }}>
                {starterCards[studyIdx].meaningVi}
              </p>
              <div style={{ marginTop: 12 }}>
                <AudioButton text={starterCards[studyIdx].hangul} label="Nghe phát âm" />
              </div>
            </div>
            <div className="between">
              <button
                type="button"
                className="btn outline"
                disabled={studyIdx === 0}
                onClick={() => setStudyIdx((i) => i - 1)}
              >
                Thẻ trước
              </button>
              {studyIdx + 1 < starterCards.length ? (
                <button type="button" className="btn" onClick={() => setStudyIdx((i) => i + 1)}>
                  Tiếp theo
                </button>
              ) : (
                <button type="button" className="btn" onClick={completeStarter}>
                  <Sparkles size={17} /> Hoàn tất 5 thẻ
                </button>
              )}
            </div>
          </div>
        ) : !round ? (
          <div className="jinju-glass stack" style={{ textAlign: "center", alignItems: "center" }}>
            <h1 style={{ color: "#ffe2a1" }}>Thắp đèn Hoa đăng Jinju</h1>
            <p>
              Đọc nghĩa tiếng Việt và gõ nhanh từ tiếng Hàn tương ứng để thắp sáng
              đèn hoa đăng trên dòng sông Namgang.
            </p>
            <div className="row" style={{ justifyContent: "center" }}>
              <span className="chip" style={{ background: "rgba(255,255,255,0.12)", color: "#fff" }}>
                Kho từ sẵn sàng: {lobby.poolCount} từ
              </span>
              <span className="chip" style={{ background: "rgba(255,208,113,0.18)", color: "#ffd884" }}>
                <Trophy size={15} /> Kỷ lục: {best} điểm
              </span>
            </div>

            <div className="stack" style={{ width: "100%", gap: 10 }}>
              <small>Chế độ gõ</small>
              <div className="row" style={{ justifyContent: "center" }}>
                <button
                  type="button"
                  className={mode === "hangul" ? "btn" : "btn outline"}
                  onClick={() => setMode("hangul")}
                >
                  Gõ Hangul (2-Beolsik tích hợp)
                </button>
                <button
                  type="button"
                  className={mode === "roman" ? "btn" : "btn outline"}
                  onClick={() => setMode("roman")}
                >
                  Gõ phiên âm Latin (Người mới)
                </button>
              </div>
              <small>Thời lượng</small>
              <div className="row" style={{ justifyContent: "center" }}>
                {([30, 60, 120] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    className={seconds === sec ? "btn" : "btn outline"}
                    onClick={() => setSeconds(sec)}
                  >
                    {sec} giây
                  </button>
                ))}
              </div>
            </div>

            <div className="row" style={{ marginTop: 8 }}>
              {lobby.poolCount > 0 || initialSetId ? (
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => startRound()}
                >
                  <Play size={18} /> Bắt đầu thắp đèn
                </button>
              ) : (
                <button type="button" className="btn" onClick={openStarter}>
                  <Sparkles size={18} /> Học nhanh 5 từ để chơi ngay
                </button>
              )}
            </div>
          </div>
        ) : round.finished ? (
          <div className="jinju-glass stack">
            <div className="between">
              <div>
                <h1 style={{ color: "#ffe2a1" }}>Hoàn thành lượt hoa đăng!</h1>
                <p>
                  Điểm số: <strong style={{ color: "#ffd884", fontSize: "1.35rem" }}>{round.score}</strong> ·{" "}
                  Đúng {round.results.filter((r) => r.correct).length}/{round.results.length} từ
                </p>
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setRound(null);
                }}
              >
                <RotateCcw size={18} /> Chơi lượt mới
              </button>
            </div>
            <div className="stack" style={{ gap: 8, maxHeight: 340, overflow: "auto" }}>
              {round.results.map((r) => (
                <div
                  key={r.id + r.hangul}
                  className="between"
                  style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    background: r.correct
                      ? "rgba(22, 120, 98, 0.28)"
                      : "rgba(196, 55, 43, 0.28)",
                  }}
                >
                  <div>
                    <strong lang="ko" style={{ color: "#fff", fontSize: "1.15rem" }}>
                      {r.hangul}
                    </strong>{" "}
                    <small>
                      [{r.pronunciation}] · {r.romanization} · {r.meaningVi}
                    </small>
                  </div>
                  <div className="row">
                    <span>{r.correct ? `+${r.points}` : r.skipped ? "Bỏ qua" : "Sai"}</span>
                    <AudioButton text={r.hangul} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="stack">
            <div
              className="jinju-glass between"
              style={{ padding: "12px 22px", borderRadius: 99 }}
            >
              <span className="row">
                <Trophy size={18} color="#ffd884" /> <b>{round.score}</b> điểm
              </span>
              <span className="row" style={{ fontSize: "1.12rem", fontWeight: 700, color: leftSec <= 10 ? "#ff9a92" : "#fff" }}>
                <Timer size={18} /> {leftSec}s
              </span>
              <span className="row">
                <Flame size={18} color="#ff9d5c" /> <b>{round.streak}</b> liên tiếp
              </span>
            </div>

            <div className="jinju-glass stack" style={{ textAlign: "center" }}>
              <small>
                Từ {round.version + 1} / {round.total} · {round.current?.syllables} âm tiết ·{" "}
                {round.mode === "hangul" ? "Chế độ Hangul" : "Chế độ Phiên âm Latin"}
              </small>
              <h2 style={{ fontSize: "1.8rem", color: "#fff" }}>
                {round.current?.meaningVi}
              </h2>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (guess.trim()) void sendAnswer(guess);
                }}
                className="row"
                style={{ justifyContent: "center" }}
              >
                <input
                  type="text"
                  autoFocus
                  value={guess}
                  onChange={(e) => {
                    if (!(round.mode === "hangul" && virtualIme)) {
                      setGuess(e.target.value);
                    }
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    round.mode === "hangul"
                      ? virtualIme
                        ? "Gõ phím QWERTY (tự ghép Hangul 2-Beolsik)…"
                        : "Gõ bằng bộ gõ tiếng Hàn của máy…"
                      : "Gõ phiên âm Latin (vd: annyeonghaseyo)…"
                  }
                  style={{
                    flex: 1,
                    background: "rgba(9,19,38,0.9)",
                    color: "#fff",
                    borderColor: "rgba(255,214,130,0.45)",
                    fontSize: "1.2rem",
                    textAlign: "center",
                  }}
                />
                <button type="submit" className="btn" disabled={busy || !guess.trim()}>
                  Gửi ↵
                </button>
              </form>

              {round.last && (
                <div style={{ fontSize: "0.94rem" }}>
                  <span
                    className="chip"
                    style={{
                      background: round.last.correct
                        ? "rgba(24, 152, 118, 0.35)"
                        : "rgba(216, 72, 60, 0.35)",
                      color: "#fff",
                    }}
                  >
                    {round.last.correct
                      ? `+${round.last.points} điểm`
                      : round.last.modeMismatch
                        ? "Cần gõ bằng chữ Hangul!"
                        : round.last.skipped
                          ? "Đã bỏ qua"
                          : "Chưa đúng"}
                  </span>{" "}
                  <strong lang="ko" style={{ color: "#ffe2a1" }}>
                    {round.last.hangul}
                  </strong>{" "}
                  <small>
                    [{round.last.pronunciation}] · {round.last.romanization} ({round.last.meaningVi})
                  </small>
                </div>
              )}

              <div className="between">
                {round.mode === "hangul" ? (
                  <button
                    type="button"
                    className="textlink"
                    style={{ color: "#ffd884" }}
                    onClick={() => setVirtualIme((v) => !v)}
                  >
                    <Keyboard size={16} />{" "}
                    {virtualIme
                      ? "Đang bật 2-Beolsik ảo (đổi sang IME máy)"
                      : "Đang dùng IME máy (bật 2-Beolsik ảo)"}
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  className="textlink"
                  style={{ color: "#c7d6ef" }}
                  disabled={busy}
                  onClick={() => void sendAnswer(null)}
                >
                  Bỏ qua <SkipForward size={16} />
                </button>
              </div>
            </div>

            {round.mode === "hangul" && virtualIme && (
              <HangulKeyboard
                onJamo={(j) => setGuess((prev) => appendJamo(prev, j))}
                onBackspace={() => setGuess((prev) => backspaceJamo(prev))}
                onSubmit={() => {
                  if (guess.trim()) void sendAnswer(guess);
                }}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
