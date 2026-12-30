"use client";
import { useState } from "react";
import { CornerDownLeft, Delete } from "lucide-react";

const ROW1 = [
  ["ㅂ", "ㅃ", "q"], ["ㅈ", "ㅉ", "w"], ["ㄷ", "ㄸ", "e"], ["ㄱ", "ㄲ", "r"], ["ㅅ", "ㅆ", "t"],
  ["ㅛ", "ㅛ", "y"], ["ㅕ", "ㅕ", "u"], ["ㅑ", "ㅑ", "i"], ["ㅐ", "ㅒ", "o"], ["ㅔ", "ㅖ", "p"],
];
const ROW2 = [
  ["ㅁ", "ㅁ", "a"], ["ㄴ", "ㄴ", "s"], ["ㅇ", "ㅇ", "d"], ["ㄹ", "ㄹ", "f"], ["ㅎ", "ㅎ", "g"],
  ["ㅗ", "ㅗ", "h"], ["ㅓ", "ㅓ", "j"], ["ㅏ", "ㅏ", "k"], ["ㅣ", "ㅣ", "l"],
];
const ROW3 = [
  ["ㅋ", "ㅋ", "z"], ["ㅌ", "ㅌ", "x"], ["ㅊ", "ㅊ", "c"], ["ㅍ", "ㅍ", "v"],
  ["ㅠ", "ㅠ", "b"], ["ㅜ", "ㅜ", "n"], ["ㅡ", "ㅡ", "m"],
];

export function HangulKeyboard({
  onJamo,
  onBackspace,
  onSubmit,
}: {
  onJamo: (jamo: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
}) {
  const [shift, setShift] = useState(false);

  function press(base: string, shifted: string) {
    onJamo(shift ? shifted : base);
    if (shift) setShift(false);
  }

  return (
    <div className="ko-kbd" role="group" aria-label="Bàn phím Hangul 2-Beolsik">
      {[ROW1, ROW2].map((row, ri) => (
        <div className="ko-kbd-row" key={ri}>
          {row.map(([base, shifted, latin]) => (
            <button
              key={latin}
              type="button"
              className="ko-key"
              onClick={() => press(base, shifted)}
            >
              <span lang="ko">{shift ? shifted : base}</span>
              <small>{latin}</small>
            </button>
          ))}
        </div>
      ))}
      <div className="ko-kbd-row">
        <button
          type="button"
          className="ko-key wide"
          aria-pressed={shift}
          style={shift ? { borderColor: "#ffd071", color: "#ffd071" } : undefined}
          onClick={() => setShift((s) => !s)}
        >
          Shift ⇧
        </button>
        {ROW3.map(([base, shifted, latin]) => (
          <button
            key={latin}
            type="button"
            className="ko-key"
            onClick={() => press(base, shifted)}
          >
            <span lang="ko">{shift ? shifted : base}</span>
            <small>{latin}</small>
          </button>
        ))}
        <button
          type="button"
          className="ko-key wide"
          aria-label="Xóa một nét Jamo"
          onClick={onBackspace}
        >
          <Delete size={18} />
        </button>
      </div>
      <div className="ko-kbd-row">
        <button
          type="button"
          className="ko-key wide"
          style={{ maxWidth: 220 }}
          onClick={onSubmit}
        >
          Gửi đáp án <CornerDownLeft size={16} />
        </button>
      </div>
    </div>
  );
}
