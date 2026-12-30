import { notFound } from "next/navigation";
import { learner } from "@/server/auth";
import { lesson } from "@/server/services/catalog";
import { memoryWords } from "@/server/services/memory";
import { MemorySession } from "@/features/lesson/memory";

export default async function MemoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await learner(`/memory/${slug}`);
  const item = await lesson(slug);
  if (!item) notFound();
  const list = memoryWords(item).map((s) => {
    const ex =
      s.examples[0] ??
      item.body.examples.find((e) =>
        e.text.includes(s.word.hangul.replace(/다$/, "")),
      ) ??
      item.body.examples[0];
    return {
      id: s.id,
      hangul: s.word.hangul,
      pronunciation: s.pronunciation,
      romanization: s.romanization,
      meaningVi: s.meaningVi,
      sentence: ex.text,
      sentencePron: ex.pronunciation,
      sentenceRoman: ex.romanization,
      translationVi: ex.translationVi,
    };
  });
  if (!list.length) notFound();

  return (
    <MemorySession
      slug={item.slug}
      title={item.title}
      lessonVersionId={item.id}
      words={list}
    />
  );
}
