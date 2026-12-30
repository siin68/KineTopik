import { learner } from "@/server/auth";
import { search } from "@/server/services/catalog";
import { db } from "@/server/repositories/db";
import { Heading } from "@/components/common";
import { LookupTabs } from "@/components/section-tabs";
import { DictionaryBrowser } from "@/features/dictionary/browser";

export default async function DictionaryPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    level?: string;
    tag?: string;
    source?: string;
    refPage?: string;
  }>;
}) {
  const user = await learner("/dictionary");
  const q = await searchParams;
  const [res, saved] = await Promise.all([
    search({
      q: q.q ?? "",
      level: q.level || undefined,
      tag: q.tag || undefined,
      source: q.source || undefined,
      refPage: q.refPage ? Number(q.refPage) : 1,
      limit: 20,
    }),
    db.savedWord.findMany({
      where: { userId: user.id },
      select: { senseId: true },
    }),
  ]);

  return (
    <div className="stack">
      <Heading
        title="Từ điển Hàn – Việt (54.606 mục)"
        sub="Tra cứu đồng thời kho từ giáo trình Kinetopik và Từ điển mở NIKL KRDICT Hàn–Việt có tự động biến âm [발음]."
      />
      <LookupTabs active="dictionary" />
      <DictionaryBrowser
        initialQuery={q.q ?? ""}
        initialLevel={q.level ?? ""}
        initialTag={q.tag ?? ""}
        initialSource={q.source ?? ""}
        items={res.items}
        reference={res.reference}
        savedIds={saved.map((s) => s.senseId)}
      />
    </div>
  );
}
