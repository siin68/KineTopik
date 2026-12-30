"use client";
import { useCallback, useContext, useEffect, useState } from "react";
import { ArrowRight, Check, Headphones, RotateCcw, X } from "lucide-react";
import {
  CONTRAST_CATEGORIES,
  KOREAN_CONTRAST_PAIRS,
  pickContrastRound,
  type ContrastCategory,
  type ContrastPair,
  type ContrastQuestion,
} from "@/lib/korean/contrast";
import { AudioButton, MediaSettings } from "@/features/lesson/audio";
import { playKorean, stopKorean } from "@/features/lesson/korean-audio";

export function ContrastDrill() {
  const prefs = useContext(MediaSettings);
  const [category, setCategory] = useState<ContrastCategory | "all">("all");
  const [queue, setQueue] = useState<ContrastQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<"a" | "b" | null>(null);
  const [firstPassCorrect, setFirstPassCorrect] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [mistakes, setMistakes] = useState<ContrastPair[]>([]);

  const speak = useCallback(
    (text: string) => {
      playKorean({
        text,
        speed: prefs.audioRate ?? 0.9,
        voice: prefs.voice ?? "",
      });
    },
    [prefs.audioRate, prefs.voice],
  );

  useEffect(() => () => stopKorean(), []);

  function start(nextCat = category) {
    stopKorean();
    const items = pickContrastRound(KOREAN_CONTRAST_PAIRS, nextCat, 10);
    setCategory(nextCat);
    setQueue(items);
    setInitialTotal(items.length);
    setIndex(0);
    setPicked(null);
    setFirstPassCorrect(0);
    setMistakes([]);
    if (items[0]) speak(items[0].pair[items[0].targetSide].hangul);
  }

  function choose(side: "a" | "b") {
    if (!queue || picked) return;
    const current = queue[index];
    if (!current) return;
    const ok = side === current.targetSide;
    setPicked(side);
    if (ok) {
      if (!current.retry) setFirstPassCorrect((n) => n + 1);
    } else {
      setMistakes((prev) =>
        prev.some((p) => p.id === current.pair.id) ? prev : [...prev, current.pair],
      );
      if (!current.retry) {
        setQueue((prev) =>
          prev
            ? [
                ...prev,
                {
                  id: current.id + "-retry-" + prev.length,
                  pair: current.pair,
                  targetSide: current.targetSide === "a" ? "b" : "a",
                  flipped: !current.flipped,
                  retry: true,
                },
              ]
            : prev,
        );
      }
    }
  }

  function next() {
    if (!queue) return;
    stopKorean();
    const nextIdx = index + 1;
    setPicked(null);
    setIndex(nextIdx);
    if (queue[nextIdx]) {
      speak(queue[nextIdx].pair[queue[nextIdx].targetSide].hangul);
    }
  }

  const current = queue && index < queue.length ? queue[index] : null;
  const finished = queue !== null && index >= queue.length;

  return (
    <section className="panel stack">
      <div>
        <h2>Luyện tai phân biệt âm Thường – Căng – Bật hơi & Nguyên âm</h2>
        <small>
          Nghe một trong hai từ dễ nhầm nhất với người Việt (ví dụ: 불 / 뿔 / 풀,
          커피 / 코피, 반 / 방) rồi chọn đáp án đúng.
        </small>
      </div>

      <div className="rail" role="group" aria-label="Chọn nhóm âm luyện tai">
        {CONTRAST_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={category === c.id ? "active" : ""}
            onClick={() => start(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {!queue && (
        <div className="panel empty stack" style={{ background: "var(--paper)" }}>
          <Headphones size={32} className="primary" />
          <p>
            Chọn nhóm âm ở trên hoặc bấm Bắt đầu để luyện 10 cặp âm tối thiểu.
          </p>
          <button type="button" className="btn" onClick={() => start(category)}>
            Bắt đầu luyện tai <ArrowRight size={18} />
          </button>
        </div>
      )}

      {current && (
        <div className="panel stack" style={{ background: "var(--paper)" }}>
          <div className="between">
            <span className="chip">
              Câu {index + 1} / {queue!.length} · {current.pair.focus}
              {current.retry ? " (Ôn lại cặp vừa nhầm)" : ""}
            </span>
            <button
              type="button"
              className="btn alt"
              onClick={() => speak(current.pair[current.targetSide].hangul)}
            >
              <Headphones size={18} /> Nghe lại
            </button>
          </div>

          <div className="answers">
            {(current.flipped ? (["b", "a"] as const) : (["a", "b"] as const)).map(
              (side, pos) => {
                const item = current.pair[side];
                const isTarget = side === current.targetSide;
                const isPicked = picked === side;
                return (
                  <button
                    key={side}
                    type="button"
                    className="option"
                    disabled={!!picked}
                    aria-pressed={isPicked}
                    style={
                      picked
                        ? isTarget
                          ? { borderColor: "var(--jade)", background: "var(--mint)" }
                          : isPicked
                            ? { borderColor: "var(--dancheong)", background: "var(--dancheong-soft)" }
                            : undefined
                        : undefined
                    }
                    onClick={() => choose(side)}
                  >
                    <span className="number">{pos + 1}</span>
                    <div>
                      <div lang="ko" style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                        {item.hangul}
                      </div>
                      <small>
                        {item.romanization} · {item.meaningVi}
                      </small>
                    </div>
                  </button>
                );
              },
            )}
          </div>

          {picked && (
            <div className={picked === current.targetSide ? "good stack" : "bad stack"}>
              <h2 className="row" style={{ fontSize: "1.05rem" }}>
                {picked === current.targetSide ? <Check size={20} /> : <X size={20} />}
                {picked === current.targetSide ? "Nghe rất chuẩn!" : "Chưa chính xác"}
              </h2>
              <p style={{ color: "var(--foreground)" }}>{current.pair.tipVi}</p>
              <div className="row">
                <AudioButton text={current.pair.a.hangul} label={`Nghe ${current.pair.a.hangul}`} />
                <AudioButton text={current.pair.b.hangul} label={`Nghe ${current.pair.b.hangul}`} />
                <button type="button" className="btn" onClick={next}>
                  Tiếp theo <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {finished && (
        <div className="panel stack" style={{ background: "var(--paper)" }}>
          <h2>
            Hoàn thành! Chính xác lần đầu: {firstPassCorrect} / {initialTotal}
          </h2>
          {mistakes.length > 0 && (
            <div className="stack" style={{ gap: 8 }}>
              <strong>Các cặp cần nghe lại:</strong>
              {mistakes.map((p) => (
                <div className="between" key={p.id}>
                  <span>
                    <strong lang="ko">{p.a.hangul}</strong> vs{" "}
                    <strong lang="ko">{p.b.hangul}</strong> — {p.tipVi}
                  </span>
                  <div className="row">
                    <AudioButton text={p.a.hangul} />
                    <AudioButton text={p.b.hangul} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <button type="button" className="btn" onClick={() => start(category)}>
            <RotateCcw size={17} /> Luyện lượt mới
          </button>
        </div>
      )}
    </section>
  );
}
