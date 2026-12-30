"use client";
import { useState } from "react";
import { BookOpen, Download } from "lucide-react";
import { toast } from "sonner";
import type { LessonBody } from "./model";
import { AudioButton } from "./audio";
import { PhoneticBadge } from "@/components/common";
import { localDb } from "./local";

export function Reading({
  body,
  title,
  slug,
  userId,
  senses,
}: {
  body: LessonBody;
  title: string;
  slug: string;
  userId: string;
  senses: unknown[];
}) {
  // 4 subtitle peel levels for Korean listening/reading training:
  // 0: Full (Hangul + [발음] + Romanization + Vietnamese)
  // 1: Hangul + [발음] (hide Vietnamese)
  // 2: Pure Hangul only
  // 3: Blind audio (hide all text until tapped!)
  const [peel, setPeel] = useState<0 | 1 | 2 | 3>(0);

  const fullDialogue = body.examples
    .slice(0, 4)
    .map((e) => e.text)
    .join(" ");

  async function saveOffline() {
    const inst = localDb();
    if (!inst) return;
    await inst.lessons.put({
      slug,
      userId,
      title,
      body,
      senses,
      savedAt: Date.now(),
    });
    toast.success("Đã lưu bài vào thiết bị để đọc ngoại tuyến.");
  }

  return (
    <section className="panel stack" aria-label="Ngữ pháp và Hội thoại">
      <div className="between">
        <h2 className="row">
          <BookOpen size={20} className="primary" /> Ngữ pháp & Hội thoại mẫu
        </h2>
        <button type="button" className="btn outline" onClick={saveOffline}>
          <Download size={16} /> Lưu ngoại tuyến
        </button>
      </div>

      <div
        style={{
          background: "var(--paper)",
          border: "1px solid var(--border)",
          borderRadius: 14,
          padding: 16,
        }}
      >
        <div className="eyebrow" style={{ marginBottom: 6 }}>
          <span /> Trọng tâm ngữ pháp & Biến âm
        </div>
        <p style={{ color: "var(--foreground)" }}>{body.grammar}</p>
      </div>

      <div className="between">
        <AudioButton text={fullDialogue} label="Nghe cả đoạn hội thoại" />
        <div className="rail" role="group" aria-label="Bóc phụ đề 4 mức">
          {(
            [
              [0, "Đầy đủ"],
              [1, "Ẩn nghĩa Việt"],
              [2, "Chỉ Hangul"],
              [3, "Nghe mù"],
            ] as const
          ).map(([lv, lbl]) => (
            <button
              key={lv}
              type="button"
              className={peel === lv ? "active" : ""}
              aria-pressed={peel === lv}
              onClick={() => setPeel(lv)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div>
        {body.examples.map((ex, i) => (
          <div className="line" key={ex.text}>
            <span className="number">{i % 2 === 0 ? "A" : "B"}</span>
            <div className="grow">
              {peel < 3 ? (
                <>
                  <div className="row" style={{ gap: 8 }}>
                    <span lang="ko" style={{ fontWeight: 600 }}>
                      {ex.text}
                    </span>
                    {peel <= 1 && (
                      <PhoneticBadge
                        written={ex.text}
                        pronounced={ex.pronunciation}
                      />
                    )}
                  </div>
                  {peel === 0 && (
                    <>
                      <small style={{ display: "block" }}>
                        {ex.romanization}
                      </small>
                      <p>{ex.translationVi}</p>
                    </>
                  )}
                </>
              ) : (
                <p>Nhấn loa để nghe và tự lặp lại câu {i + 1}…</p>
              )}
            </div>
            <AudioButton text={ex.text} />
          </div>
        ))}
      </div>
    </section>
  );
}
