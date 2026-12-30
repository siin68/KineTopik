"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, Radio, SkipForward } from "lucide-react";
import type { ReflexItem } from "@/lib/reflex";
import { playKorean, stopKorean } from "@/features/lesson/korean-audio";
import { PhoneticBadge } from "@/components/common";

export function ShadowingDeck({ items }: { items: ReflexItem[] }) {
  const [idx, setIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<"idle" | "slow" | "pause" | "normal">("idle");
  const timerRef = useRef<number | null>(null);
  const current = items[idx];

  const stopAll = () => {
    setRunning(false);
    setPhase("idle");
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    stopKorean();
  };

  useEffect(() => stopAll, []);

  function runLine(i: number) {
    const item = items[i];
    if (!item) return;
    setIdx(i);
    setRunning(true);
    setPhase("slow");
    playKorean({
      text: item.text,
      speed: 0.78,
      onFinish: () => {
        setPhase("pause");
        timerRef.current = window.setTimeout(() => {
          setPhase("normal");
          playKorean({
            text: item.text,
            speed: 1.0,
            onFinish: () => {
              timerRef.current = window.setTimeout(() => {
                runLine((i + 1) % items.length);
              }, 1500);
            },
          });
        }, 2200);
      },
    });
  }

  if (!current) return null;

  return (
    <section className="panel stack">
      <div className="between">
        <div>
          <h2 className="row">
            <Radio size={20} className="primary" /> Nghe nhại rảnh tay (Shadowing 3 nhịp)
          </h2>
          <small>
            Nhịp 1: Đọc chậm 0.78× → Nhịp 2: Nghỉ 2,2s để bạn nói đuổi theo → Nhịp 3: Đọc chuẩn 1.0×.
          </small>
        </div>
        <span className="chip">
          Câu {idx + 1} / {items.length}
        </span>
      </div>

      <div className="panel stack" style={{ background: "var(--paper)", textAlign: "center", alignItems: "center" }}>
        <span className="level-pill">
          {phase === "slow"
            ? "Nhịp 1 · Nghe chậm (0.78×)"
            : phase === "pause"
              ? "Nhịp 2 · Đến lượt bạn nói đuổi!"
              : phase === "normal"
                ? "Nhịp 3 · Nghe tốc độ chuẩn (1.0×)"
                : current.lessonTitle}
        </span>
        <div lang="ko" style={{ fontSize: "1.65rem", fontWeight: 700 }}>
          {current.text}
        </div>
        <div className="row" style={{ justifyContent: "center" }}>
          <PhoneticBadge written={current.text} pronounced={current.pronunciation} />
          <small>{current.romanization}</small>
        </div>
        <p style={{ color: "var(--foreground)" }}>{current.translationVi}</p>
        <div className="row">
          {running ? (
            <button type="button" className="btn warn" onClick={stopAll}>
              <Pause size={18} /> Tạm dừng
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => runLine(idx)}>
              <Play size={18} /> Bắt đầu Shadowing
            </button>
          )}
          <button
            type="button"
            className="btn outline"
            onClick={() => {
              stopAll();
              const next = (idx + 1) % items.length;
              setIdx(next);
            }}
          >
            Câu tiếp <SkipForward size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
