import Link from "next/link";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { Heading } from "@/components/common";
import { LookupTabs } from "@/components/section-tabs";
import { WordLine } from "@/features/dictionary/words";
import { Enroll } from "@/features/lesson/actions";
import { tracks } from "@/lib/validation";

export default async function VocabularyPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; tag?: string }>;
}) {
  const user = await learner("/vocabulary");
  const { level, tag } = await searchParams;

  const [senses, saved] = await Promise.all([
    db.wordSense.findMany({
      where: {
        reviewStatus: "PUBLISHED",
        ...(level ? { level } : {}),
        ...(tag ? { tag } : {}),
      },
      include: { word: true },
      orderBy: [{ level: "asc" }, { normalizedRoman: "asc" }],
      take: 120,
    }),
    db.savedWord.findMany({
      where: { userId: user.id },
      select: { senseId: true },
    }),
  ]);
  const savedSet = new Set(saved.map((s) => s.senseId));

  return (
    <div className="stack">
      <Heading
        title="Kho từ vựng giáo trình Kinetopik"
        sub="Lọc theo cấp TOPIK 1–6 hoặc chuyên đề và thêm nhanh vào lịch ôn FSRS."
      />
      <LookupTabs active="vocabulary" />

      <div className="panel stack">
        <div className="rail">
          <Link href="/vocabulary" className={!level && !tag ? "active" : ""}>
            Tất cả
          </Link>
          {["1", "2", "3", "4", "5", "6"].map((lv) => (
            <Link
              key={lv}
              href={`/vocabulary?level=${lv}`}
              className={level === lv ? "active" : ""}
            >
              TOPIK {lv}
            </Link>
          ))}
          {Object.entries(tracks).map(([k, v]) => (
            <Link
              key={k}
              href={`/vocabulary?tag=${k}`}
              className={tag === k ? "active" : ""}
            >
              {v}
            </Link>
          ))}
        </div>

        <div className="between">
          <small>Đang hiển thị {senses.length} từ vựng</small>
          {senses.length > 0 && (
            <Enroll
              ids={senses.slice(0, 40).map((s) => s.id)}
              label={`Thêm ${Math.min(40, senses.length)} từ vào lịch ôn FSRS`}
            />
          )}
        </div>

        <div>
          {senses.map((s) => (
            <WordLine key={s.id} sense={s} saved={savedSet.has(s.id)} />
          ))}
        </div>
      </div>
    </div>
  );
}
