import {
  ArrowRight,
  ChevronLeft,
  ChevronsUp,
  Headphones,
  SlidersHorizontal,
  Speech,
} from "lucide-react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { lesson, catalog } from "@/server/services/catalog";
import { advanceLink, stepFor } from "@/lib/stages";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { Begin, Enroll } from "@/features/lesson/actions";
import { Reading } from "@/features/lesson/reading";
import { WordLine } from "@/features/dictionary/words";
import { Recall } from "@/features/lesson/recall";
import { tracks } from "@/lib/validation";
import { due } from "@/server/services/reviews";
import { memoryWords } from "@/server/services/memory";
import { conjugateKorean } from "@/lib/korean/conjugation";

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const u = await learner("/learn/" + slug);
  const [item, saved, cards, all] = await Promise.all([
    lesson(slug),
    db.savedWord.findMany({ where: { userId: u.id } }),
    due(u.id),
    catalog(),
  ]);
  if (!item) notFound();

  const stage = stepFor(all, item.slug)?.current;
  const advance = advanceLink(all, item.lessonId);
  const active = await db.attempt.findFirst({
    where: {
      userId: u.id,
      lesson: { lessonId: item.lessonId },
      mode: "lesson",
      status: "OPEN",
    },
  });

  const verbs = item.senses
    .filter(
      (s) =>
        (s.pos === "Động từ" || s.pos === "Tính từ") &&
        s.word.hangul.endsWith("다"),
    )
    .slice(0, 4);

  return (
    <div className="stack">
      <header className="between">
        <div>
          <Link
            className="textlink"
            href={
              "/learn?track=" +
              item.track +
              (stage ? "&level=" + stage.level : "")
            }
          >
            <ChevronLeft size={16} />{" "}
            {stage?.title ?? tracks[item.track as keyof typeof tracks]}
          </Link>
          <h1 style={{ marginTop: 4 }}>{item.title}</h1>
          <p>{item.objectives}</p>
        </div>
        <div className="row">
          <Begin
            lessonId={item.lessonId}
            label={
              active ? "Tiếp tục câu " + (active.cursor + 1) : "Làm bài tập"
            }
          />
          {advance && (
            <Link
              href={advance.href}
              className="btn alt"
              title={"Lên " + advance.next}
            >
              <ChevronsUp size={18} /> Học vượt
            </Link>
          )}
        </div>
      </header>

      <div className="split">
        <div className="stack">
          {item.senses.length > 0 && (
            <Recall
              key={item.id}
              cards={item.senses.map((s) => ({
                id: s.id,
                hangul: s.word.hangul,
                hanja: s.word.hanja,
                pronunciation: s.pronunciation,
                romanization: s.romanization,
                sinoVi: s.sinoVi,
                meaningVi: s.meaningVi,
                pos: s.pos,
                example:
                  s.examples[0] ??
                  item.body.examples.find((ex) =>
                    ex.text.includes(s.word.hangul.replace(/다$/, "")),
                  ),
              }))}
            >
              {item.senses.map((w) => (
                <WordLine
                  key={w.id}
                  sense={w}
                  saved={saved.some((x) => x.senseId === w.id)}
                />
              ))}
            </Recall>
          )}

          {memoryWords(item).length > 0 && (
            <Link
              href={"/memory/" + item.slug}
              className="panel row"
              style={{ background: "var(--tint)", borderColor: "var(--primary)" }}
            >
              <span className="skill-icon" style={{ background: "var(--card)" }}>
                <Speech size={22} />
              </span>
              <div className="grow">
                <b style={{ color: "var(--primary)" }}>Nhớ từ, nói câu (Active Recall)</b>
                <small style={{ display: "block" }}>
                  Nghe mẫu → Điền từ còn thiếu → Tự nói thành câu theo ngữ cảnh & hẹn ôn FSRS
                </small>
              </div>
              <ArrowRight size={20} className="primary" />
            </Link>
          )}

          <Reading
            body={item.body}
            title={item.title}
            slug={item.slug}
            userId={u.id}
            senses={item.senses}
          />

          <div className="row">
            <Begin
              lessonId={item.lessonId}
              label={`Luyện tập tổng hợp · ${item._count.exercises} câu`}
            />
            <Begin
              lessonId={item.lessonId}
              mode="listen"
              alt
              label="Chỉ luyện nghe bài này"
            />
          </div>
        </div>

        <aside className="stack">
          {cards.length > 0 && (
            <div className="panel stack">
              <h3>Ôn thẻ đến hạn trước khi học</h3>
              <p>Bạn có {cards.length} thẻ FSRS đang chờ ôn.</p>
              <Link className="btn alt" href="/review">
                Ôn ngay ({cards.length})
              </Link>
            </div>
          )}

          {verbs.length > 0 && (
            <div className="panel stack">
              <h3 className="row">
                <SlidersHorizontal size={18} className="primary" /> Chia đuôi trong bài
              </h3>
              {verbs.map((v) => {
                const c = conjugateKorean(v.word.hangul, v.irregular);
                if (!c) return null;
                return (
                  <div
                    key={v.id}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: "var(--paper)",
                      border: "1px solid var(--border)",
                      fontSize: "0.86rem",
                    }}
                  >
                    <strong lang="ko">{v.word.hangul}</strong> ({v.meaningVi})
                    <div>• Lịch sự: <strong lang="ko">{c.politePresent}</strong></div>
                    <div>• Trang trọng: <strong lang="ko">{c.formalPresent}</strong></div>
                  </div>
                );
              })}
              <Link href="/practice/conjugation" className="textlink">
                Mở Phòng luyện chia đuôi <ArrowRight size={15} />
              </Link>
            </div>
          )}

          <div className="panel stack">
            <h3 className="row">
              <Headphones size={18} className="primary" /> Thêm vào lịch ôn
            </h3>
            <p>Chủ động thêm toàn bộ {item.senses.length} từ của bài vào lịch FSRS.</p>
            <Enroll ids={item.senses.map((s) => s.id)} />
          </div>
        </aside>
      </div>
    </div>
  );
}
