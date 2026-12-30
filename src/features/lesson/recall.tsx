"use client";
import { useState } from "react";
import { Layers, RotateCcw } from "lucide-react";
import { AudioButton } from "./audio";
import { Enroll } from "./actions";
import { PhoneticBadge, SinoBadge } from "@/components/common";

type Card = {
  id: string;
  hangul: string;
  hanja: string;
  pronunciation: string;
  romanization: string;
  sinoVi: string | null;
  meaningVi: string;
  pos: string;
  example?: {
    text: string;
    pronunciation: string;
    romanization: string;
    translationVi: string;
  };
};

export function Recall({
  cards,
  children,
}: {
  cards: Card[];
  children: React.ReactNode;
}) {
  const [mode, setMode] = useState<"list" | "flash">("list");
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [weakIds, setWeakIds] = useState<string[]>([]);

  const cur = cards[idx];

  return (
    <section className="panel stack" aria-label="Từ vựng trong bài">
      <div className="between">
        <div>
          <h2>Từ vựng trọng tâm ({cards.length} từ)</h2>
          <small>
            Chú ý huy hiệu biến âm <span className="phon-badge">Đọc: [발음]</span> và
            gốc <span className="sino-pill">Hán–Việt</span> để nhớ nhanh gấp đôi.
          </small>
        </div>
        <div className="row">
          <button
            type="button"
            className={mode === "list" ? "btn alt" : "btn outline"}
            onClick={() => setMode("list")}
          >
            Danh sách
          </button>
          <button
            type="button"
            className={mode === "flash" ? "btn alt" : "btn outline"}
            onClick={() => {
              setMode("flash");
              setIdx(0);
              setFlipped(false);
            }}
          >
            <Layers size={17} /> Thẻ lật tự ôn
          </button>
        </div>
      </div>

      {mode === "list" ? (
        <div>{children}</div>
      ) : cur ? (
        <div className="stack" style={{ alignItems: "center", paddingBlock: 12 }}>
          <small>
            Thẻ {idx + 1} / {cards.length} · {cur.pos}
          </small>
          <div
            className="panel stack"
            style={{
              width: "100%",
              maxWidth: 520,
              textAlign: "center",
              alignItems: "center",
              background: "var(--paper)",
            }}
          >
            <div className="hangul" lang="ko">
              {cur.hangul}
            </div>
            <AudioButton text={cur.hangul} label="Nghe" />
            {flipped ? (
              <div className="stack" style={{ alignItems: "center", gap: 8 }}>
                <div className="row" style={{ justifyContent: "center" }}>
                  <strong>{cur.romanization}</strong>
                  <PhoneticBadge
                    written={cur.hangul}
                    pronounced={cur.pronunciation}
                  />
                  <SinoBadge hanja={cur.hanja} sinoVi={cur.sinoVi} />
                </div>
                <p style={{ fontSize: "1.12rem", color: "var(--foreground)", fontWeight: 600 }}>
                  {cur.meaningVi}
                </p>
                {cur.example && (
                  <small>
                    <span lang="ko">{cur.example.text}</span> —{" "}
                    {cur.example.translationVi}
                  </small>
                )}
              </div>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={() => setFlipped(true)}
              >
                Lật xem nghĩa & Biến âm
              </button>
            )}
          </div>
          <div className="row">
            <button
              type="button"
              className="btn outline"
              onClick={() => {
                if (!weakIds.includes(cur.id)) setWeakIds((p) => [...p, cur.id]);
                setFlipped(false);
                setIdx((i) => (i + 1) % cards.length);
              }}
            >
              <RotateCcw size={16} /> Đánh dấu cần ôn
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setFlipped(false);
                setIdx((i) => (i + 1) % cards.length);
              }}
            >
              Đã nhớ · Thẻ tiếp
            </button>
          </div>
          {weakIds.length > 0 && (
            <Enroll
              ids={weakIds}
              label={`Thêm ${weakIds.length} từ cần ôn vào lịch FSRS`}
            />
          )}
        </div>
      ) : null}
    </section>
  );
}
