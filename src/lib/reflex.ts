export type ReflexItem = {
  id: string;
  text: string;
  pronunciation: string;
  romanization: string;
  translationVi: string;
  lessonTitle: string;
  track: string;
};

export type ReflexQuestion = {
  id: string;
  item: ReflexItem;
  choices: string[];
  retry?: boolean;
};

export function buildReflexRound(
  items: ReflexItem[],
  count = 10,
): ReflexQuestion[] {
  const unique = new Map<string, ReflexItem>();
  for (const item of items) {
    if (!unique.has(item.text)) unique.set(item.text, item);
  }
  const all = [...unique.values()];
  const chosen = [...all].sort(() => Math.random() - 0.5).slice(0, count);
  return chosen.map((item, idx) => {
    const wrongs = all
      .filter((other) => other.translationVi !== item.translationVi)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((other) => other.translationVi);
    const choices = [item.translationVi, ...wrongs].sort(
      () => Math.random() - 0.5,
    );
    return { id: `${item.id}-${idx}`, item, choices };
  });
}
