import Link from "next/link";
import rawLessons from "../../../../../content/lessons.json";
import { learner } from "@/server/auth";
import { Heading } from "@/components/common";
import { ContrastDrill } from "@/features/work/contrast";
import { ReflexDrill } from "@/features/work/reflex";
import { ShadowingDeck } from "@/features/work/shadowing";
import type { ReflexItem } from "@/lib/reflex";

export default async function ListeningPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await learner("/practice/listening");
  const { tab = "contrast" } = await searchParams;
  const items: ReflexItem[] = rawLessons.flatMap((l) =>
    l.examples.map((ex, i) => ({
      id: `${l.slug}-${i}`,
      text: ex.text,
      pronunciation: ex.pronunciation,
      romanization: ex.romanization,
      translationVi: ex.translationVi,
      lessonTitle: l.title,
      track: l.track,
    })),
  );

  return (
    <div className="stack">
      <Heading
        title="Luyện nghe & Phân biệt âm tiếng Hàn"
        sub="Luyện tai 3 bậc phụ âm Thường–Căng–Bật hơi, phản xạ 5 giây ẩn chữ và Shadowing 3 nhịp."
      />
      <nav className="section-tabs" aria-label="Chế độ luyện nghe">
        <Link
          href="/practice/listening?tab=contrast"
          aria-current={tab === "contrast" ? "page" : undefined}
        >
          Phân biệt âm & Biến âm
        </Link>
        <Link
          href="/practice/listening?tab=reflex"
          aria-current={tab === "reflex" ? "page" : undefined}
        >
          Phản xạ 5 giây
        </Link>
        <Link
          href="/practice/listening?tab=shadowing"
          aria-current={tab === "shadowing" ? "page" : undefined}
        >
          Shadowing 3 nhịp
        </Link>
      </nav>
      {tab === "reflex" ? (
        <ReflexDrill items={items} />
      ) : tab === "shadowing" ? (
        <ShadowingDeck items={items} />
      ) : (
        <ContrastDrill />
      )}
    </div>
  );
}
