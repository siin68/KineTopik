import rawLessons from "../../../../../content/lessons.json";
import { learner } from "@/server/auth";
import { Heading } from "@/components/common";
import { SpeakingStudio } from "@/features/work/speaking";

export default async function SpeakingPage() {
  await learner("/practice/speaking");
  const items = rawLessons.flatMap((l) =>
    l.examples.slice(0, 2).map((ex, i) => ({
      id: `${l.slug}-${i}`,
      hangul: ex.text,
      pronunciation: ex.pronunciation,
      romanization: ex.romanization,
      translationVi: ex.translationVi,
      lessonTitle: l.title,
    })),
  );
  return (
    <div className="stack">
      <Heading
        title="Luyện nói & Tự chấm phát âm"
        sub="Nghe phát âm tiếng Hàn chuẩn, tự ghi âm đối chiếu và lưu các câu có biến âm khó vào Sổ tay."
      />
      <SpeakingStudio items={items} />
    </div>
  );
}
