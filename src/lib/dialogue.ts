export type DialogueLine = {
  text: string;
  pronunciation: string;
  romanization: string;
  translationVi: string;
};

export type DialogueTurn = DialogueLine & {
  speaker: "A" | "B";
  index: number;
};

export function toTurns(lines: DialogueLine[]): DialogueTurn[] {
  return lines.slice(0, 4).map((line, index) => ({
    ...line,
    speaker: index % 2 === 0 ? "A" : "B",
    index,
  }));
}

export function buildReplyOptions(
  target: DialogueLine,
  pool: DialogueLine[],
): DialogueLine[] {
  const distractors = pool
    .filter((item) => item.text !== target.text)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);
  return [target, ...distractors].sort(() => Math.random() - 0.5);
}
