import { tracks } from "./validation";

export const topikLevels = ["1", "2", "3", "4", "5", "6"] as const;
export const missLimit = 3;

type Lesson = {
  id: string;
  slug: string;
  unit: { course: { track: string; level: string } };
};

export function orderLessons<T extends Lesson>(all: T[]) {
  const topik = all
    .filter((l) => l.unit.course.track === "topik")
    .sort(
      (a, b) =>
        topikLevels.indexOf(a.unit.course.level as (typeof topikLevels)[number]) -
        topikLevels.indexOf(b.unit.course.level as (typeof topikLevels)[number]),
    );
  let i = 0;
  return all.map((l) => (l.unit.course.track === "topik" ? topik[i++] : l));
}

export function stagesFor<T extends Lesson>(all: T[], track: string) {
  const lessons = all.filter((l) => l.unit.course.track === track);
  if (track === "topik")
    return topikLevels.flatMap((level) => {
      const items = lessons.filter((l) => l.unit.course.level === level);
      const band = Number(level) <= 2 ? "TOPIK I" : "TOPIK II";
      return items.length
        ? [{ key: "topik-" + level, level, title: `${band} · Cấp ${level}`, items }]
        : [];
    });
  const size = track === "factory" ? 2 : 1;
  return lessons
    .filter((_, i) => i % size === 0)
    .map((_, i) => {
      const level = String(i + 1);
      const label = tracks[track as keyof typeof tracks] ?? track;
      return {
        key: track + "-" + level,
        level,
        title: lessons.length <= size ? label : label + " · Chặng " + level,
        items: lessons.slice(i * size, (i + 1) * size),
      };
    });
}

export function stepFor<T extends Lesson>(all: T[], slug: string) {
  const track = all.find((l) => l.slug === slug)?.unit.course.track;
  if (!track) return null;
  const stages = stagesFor(all, track);
  const index = stages.findIndex((stage) =>
    stage.items.some((l) => l.slug === slug),
  );
  if (index < 0) return null;
  const foundation = track === "hangul" ? "topik" : null;
  const next =
    stages[index + 1] ?? (foundation ? stagesFor(all, foundation)[0] : undefined);
  const covered = stages.slice(0, index + 1).flatMap((s) => s.items);
  return { current: stages[index], next, covered };
}

export const unifiedTrackOrder = [
  "hangul",
  "topik",
  "daily",
  "office",
  "factory",
] as const;

export function unifiedRoadmap<T extends Lesson>(all: T[]) {
  const ordered = orderLessons(all);
  return unifiedTrackOrder.flatMap((track) => {
    const trackLabel = tracks[track] ?? track;
    const phase =
      track === "hangul"
        ? "Nền tảng Hangul & Biến âm"
        : track === "topik"
          ? "Chuẩn TOPIK I–II"
          : "Giao tiếp & Công việc";
    return stagesFor(ordered, track).map((stage) => {
      const firstSlug = stage.items[0]?.slug ?? "";
      const step = firstSlug ? stepFor(ordered, firstSlug) : null;
      return {
        ...stage,
        track,
        trackLabel,
        phase,
        firstSlug,
        nextTitle: step?.next?.title ?? null,
      };
    });
  });
}

export function advanceLink<T extends Lesson>(all: T[], lessonId: string) {
  const slug = all.find((l) => l.id === lessonId)?.slug;
  const step = slug && stepFor(all, slug);
  return step && step.next
    ? {
        href: "/advance/" + encodeURIComponent(slug),
        current: step.current.title,
        next: step.next.title,
      }
    : null;
}
