"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AudioButton } from "./audio";
import { PhoneticBadge } from "@/components/common";

type Card = {
  hangul: string;
  pronunciation: string;
  romanization: string;
  meaningVi: string;
  sinoVi?: string | null;
};

export function WordDeck({ cards }: { cards: Card[] }) {
  const [index, setIndex] = useState(0);
  if (!cards.length) return null;
  const current = cards[index];
  return (
    <div className="deck" aria-label="Thẻ từ tiếng Hàn mẫu">
      <div className="deck-content">
        <div className="grow">
          <b lang="ko">{current.hangul}</b>
          <div className="row" style={{ gap: 6, marginTop: 2 }}>
            <strong>{current.romanization}</strong>
            <PhoneticBadge
              written={current.hangul}
              pronounced={current.pronunciation}
            />
          </div>
          <p>{current.meaningVi}</p>
        </div>
        <AudioButton text={current.hangul} />
      </div>
      <div className="deck-nav">
        <button
          type="button"
          className="icon"
          aria-label="Từ trước"
          onClick={() => setIndex((i) => (i - 1 + cards.length) % cards.length)}
        >
          <ChevronLeft size={18} />
        </button>
        <div className="deck-dots" aria-hidden="true">
          {cards.map((c, i) => (
            <span key={c.hangul} className={i === index ? "selected" : ""} />
          ))}
        </div>
        <button
          type="button"
          className="icon"
          aria-label="Từ tiếp theo"
          onClick={() => setIndex((i) => (i + 1) % cards.length)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
