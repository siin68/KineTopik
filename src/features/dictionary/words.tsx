"use client";
import Link from "next/link";
import { useContext } from "react";
import { AudioButton, MediaSettings } from "@/features/lesson/audio";
import { SaveWordButton } from "@/features/lesson/actions";
import { PhoneticBadge, SinoBadge } from "@/components/common";

export type SenseRow = {
  id: string;
  pronunciation: string;
  romanization: string;
  sinoVi: string | null;
  meaningVi: string;
  pos: string;
  level: string | null;
  tag: string;
  word: { hangul: string; hanja: string };
};

export function WordLine({
  sense,
  saved = false,
  showRoman,
}: {
  sense: SenseRow;
  saved?: boolean;
  showRoman?: boolean;
}) {
  const prefs = useContext(MediaSettings);
  const roman = showRoman ?? prefs.showRomanization ?? true;
  const phon = prefs.showPhonetics ?? true;
  const sino = prefs.showSinoVi ?? true;

  return (
    <div className="line word-row">
      <div className="grow">
        <div className="row" style={{ gap: 8 }}>
          <Link
            href={`/words/${sense.id}`}
            lang="ko"
            style={{ fontSize: "1.35rem", fontWeight: 700 }}
          >
            {sense.word.hangul}
          </Link>
          {roman && <strong>{sense.romanization}</strong>}
          <PhoneticBadge
            written={sense.word.hangul}
            pronounced={sense.pronunciation}
            show={phon}
          />
          <SinoBadge
            hanja={sense.word.hanja}
            sinoVi={sense.sinoVi}
            show={sino}
          />
          {sense.level && <span className="level-pill">TOPIK {sense.level}</span>}
          <small>{sense.pos}</small>
        </div>
        <p>{sense.meaningVi}</p>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <AudioButton text={sense.word.hangul} />
        <SaveWordButton senseId={sense.id} initialSaved={saved} />
      </div>
    </div>
  );
}
