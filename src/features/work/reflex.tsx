"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, Headphones, RotateCcw, X, Zap } from "lucide-react";
import { buildReflexRound, type ReflexItem, type ReflexQuestion } from "@/lib/reflex";
import { playKorean, stopKorean } from "@/features/lesson/korean-audio";
import { PhoneticBadge } from "@/components/common";

export function ReflexDrill({ items }: { items: ReflexItem[] }) {
  const [queue, setQueue] = useState<ReflexQuestion[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [timer, setTimer] = useState(5);
  const [correctCount, setCorrectCount] = useState(0);

  const speak = useCallback((text: string) => {
    playKorean({ text, speed: 0.96 });
  }, []);

  useEffect(() => () => stopKorean(), []);

  function start() {
    const q = buildReflexRound(items, 10);
    setQueue(q);
    setIdx(0);
    setPicked(null);
    setTimer(5);
    setCorrectCount(0);
    if (q[0]) speak(q[0].item.text);
  }

  const current = queue && idx < queue.length ? queue[idx] : null;
  const finished = queue !== null && idx >= queue.length;

  useEffect(() => {
    if (!current || picked) return;
    const id = window.setInterval(() => {
      setTimer((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          setPicked("__timeout__");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [current, picked]);

  function select(choice: string) {
    if (!current || picked) return;
    setPicked(choice);
    if (choice === current.item.translationVi) {
      setCorrectCount((c) => c + 1);
    }
  }

  function next() {
    if (!queue) return;
    const n = idx + 1;
    setIdx(n);
    setPicked(null);
    setTimer(5);
    if (queue[n]) speak(queue[n].item.text);
  }

  return (
    <section className="panel stack">
      <div className="between">
        <div>
          <h2 className="row">
            <Zap size={20} className="primary" /> Phản xạ nghe 5 giây (Ẩn chữ)
          </h2>
          <small>
            Nghe câu tiếng Hàn thực tế và chọn nghĩa tiếng Việt trong 5 giây — rèn tai hiểu trực tiếp không dịch thầm.
          </small>
        </div>
      </div>

      {!queue && (
        <div className="panel empty stack" style={{ background: "var(--paper)" }}>
          <Zap size={32} className="primary" />
          <p>Kho {items.length} câu hội thoại đã sẵn sàng.</p>
          <button type="button" className="btn" onClick={start}>
            Bắt đầu phản xạ 5 giây <ArrowRight size={18} />
          </button>
        </div>
      )}

      {current && (
        <div className="panel stack" style={{ background: "var(--paper)" }}>
          <div className="between">
            <span className="chip">
              Câu {idx + 1} / {queue!.length} · {current.item.lessonTitle}
            </span>
            <strong style={{ color: timer <= 2 ? "var(--dancheong)" : "var(--primary)" }}>
              {picked ? "Đã chốt" : `${timer} giây`}
            </strong>
          </div>
          <div className="row" style={{ justifyContent: "center" }}>
            <button
              type="button"
              className="btn alt"
              onClick={() => speak(current.item.text)}
            >
              <Headphones size={18} /> Nghe lại câu này
            </button>
          </div>
          <div className="answers">
            {current.choices.map((c, i) => (
              <button
                key={c}
                type="button"
                className="option"
                disabled={!!picked}
                aria-pressed={picked === c}
                onClick={() => select(c)}
              >
                <span className="number">{i + 1}</span>
                <span>{c}</span>
              </button>
            ))}
          </div>
          {picked && (
            <div className={picked === current.item.translationVi ? "good stack" : "bad stack"}>
              <h2 className="row" style={{ fontSize: "1.05rem" }}>
                {picked === current.item.translationVi ? <Check size={18} /> : <X size={18} />}
                {picked === current.item.translationVi
                  ? "Phản xạ nhanh lắm!"
                  : picked === "__timeout__"
                    ? "Hết 5 giây!"
                    : "Chưa đúng nghĩa"}
              </h2>
              <div className="row">
                <strong lang="ko" style={{ fontSize: "1.18rem" }}>
                  {current.item.text}
                </strong>
                <PhoneticBadge
                  written={current.item.text}
                  pronounced={current.item.pronunciation}
                />
              </div>
              <p style={{ color: "var(--foreground)" }}>
                {current.item.translationVi}
              </p>
              <button type="button" className="btn" onClick={next}>
                Câu tiếp <ArrowRight size={17} />
              </button>
            </div>
          )}
        </div>
      )}

      {finished && (
        <div className="panel empty stack" style={{ background: "var(--paper)" }}>
          <h2>
            Kết quả: {correctCount} / {queue!.length} câu đúng trong 5 giây
          </h2>
          <button type="button" className="btn" onClick={start}>
            <RotateCcw size={17} /> Chơi vòng mới
          </button>
        </div>
      )}
    </section>
  );
}
