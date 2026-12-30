import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  ChevronsUp,
  Factory,
  Languages,
  MessagesSquare,
  Route,
  School,
} from "lucide-react";
import { learner } from "@/server/auth";
import { catalog } from "@/server/services/catalog";
import { db } from "@/server/repositories/db";
import { tracks } from "@/lib/validation";
import { stagesFor, stepFor, topikLevels, unifiedRoadmap } from "@/lib/stages";
import { Empty, Heading } from "@/components/common";
import { StudyTabs } from "@/components/section-tabs";
import { Progress } from "@/components/ui/progress";

const symbols = {
  hangul: Languages,
  topik: School,
  daily: MessagesSquare,
  office: Building2,
  factory: Factory,
};

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ track?: string; level?: string }>;
}) {
  const u = await learner("/learn");
  const q = await searchParams;
  const track = q.track || u.settings.track || "all";
  const isAll = track === "all";
  const isTopik = track === "topik";

  const [all, progress] = await Promise.all([
    catalog(),
    db.lessonProgress.findMany({ where: { userId: u.id } }),
  ]);

  const passed = new Set(
    progress
      .filter((p) => p.completedAt || p.status === "ADVANCED")
      .map((p) => p.lessonId),
  );
  const stages = isAll ? [] : stagesFor(all, track);
  const fullPath = isAll ? unifiedRoadmap(all) : [];
  const recommended =
    stages.find((s) => s.items.some((l) => !passed.has(l.id))) ?? stages.at(-1);
  const current = q.level
    ? stages.find((s) => s.level === q.level)
    : recommended;
  const items = current?.items ?? [];
  const next = items.length ? stepFor(all, items[0].slug)?.next : null;
  const completed = items.filter((l) => passed.has(l.id)).length;
  const first = items.find((l) => !passed.has(l.id)) ?? items[0];

  return (
    <>
      <Heading
        title="Lộ trình tiếng Hàn"
        sub="Từ Hangul 40 & Biến âm đến TOPIK I–II (Cấp 1–6), Đời sống, Văn phòng và Nhà máy EPS."
      >
        <Link href="/onboarding" className="textlink">
          Đánh giá lại trình độ
        </Link>
      </Heading>
      <StudyTabs active={isAll ? "all" : "tracks"} />

      <div className="stack">
        <nav className="rail track-list" aria-label="Chủ đề học">
          <Link
            aria-current={isAll ? "page" : undefined}
            className={isAll ? "active" : ""}
            href="/learn?track=all"
          >
            <Route size={19} /> Trọn bộ
          </Link>
          {Object.entries(tracks).map(([key, title]) => {
            const Icon = symbols[key as keyof typeof symbols];
            return (
              <Link
                key={key}
                aria-current={track === key ? "page" : undefined}
                className={track === key ? "active" : ""}
                href={"/learn?track=" + key}
              >
                <Icon size={19} />
                {title}
              </Link>
            );
          })}
        </nav>

        {isTopik && (
          <div className="panel stack">
            <div className="rail">
              {topikLevels.map((l) => {
                const active = (q.level ?? current?.level ?? "1") === l;
                return (
                  <Link
                    key={l}
                    className={active ? "active" : ""}
                    aria-current={active ? "page" : undefined}
                    href={"/learn?track=topik&level=" + l}
                  >
                    {Number(l) <= 2 ? "TOPIK I" : "TOPIK II"} · Cấp {l}
                  </Link>
                );
              })}
            </div>
            <small>
              Mỗi cấp TOPIK tích hợp từ vựng có gốc Hán–Việt, biến âm [발음],
              chia đuôi kính ngữ và bài tập SOV sát chuẩn đề thi.
            </small>
          </div>
        )}

        {isAll ? (
          <div className="stack">
            <section className="panel stack">
              <div className="between">
                <div>
                  <h2>1 lộ trình liền mạch từ Hangul đến TOPIK 6 & Công việc</h2>
                  <small>
                    Hangul & Biến âm → TOPIK I–II (1–6) → Đời sống → Văn phòng → Nhà máy EPS.
                  </small>
                </div>
                <strong>
                  {all.filter((l) => passed.has(l.id)).length} / {all.length} bài
                </strong>
              </div>
              <Progress
                aria-label="Tiến độ toàn lộ trình"
                value={
                  (100 * all.filter((l) => passed.has(l.id)).length) /
                  Math.max(1, all.length)
                }
              />
            </section>
            <div className="panel lessons">
              {fullPath.map((stage, idx) => {
                const stageDone = stage.items.filter((l) => passed.has(l.id)).length;
                const allDone = stageDone === stage.items.length;
                const nextLesson =
                  stage.items.find((l) => !passed.has(l.id)) ?? stage.items[0];
                return (
                  <details key={stage.key} open={idx === 0 || (!allDone && stageDone > 0)}>
                    <summary>
                      <span className={allDone ? "number completed" : "number"}>
                        {allDone ? <Check size={18} /> : idx + 1}
                      </span>
                      <span className="grow">
                        {stage.title}{" "}
                        <small>
                          · {stage.phase} · {stageDone}/{stage.items.length} bài
                        </small>
                      </span>
                      <ChevronDown size={18} />
                    </summary>
                    <div className="stack" style={{ paddingBottom: 14 }}>
                      <div className="rail">
                        {stage.items.map((l) => (
                          <Link
                            key={l.id}
                            href={"/learn/" + l.slug}
                            className={passed.has(l.id) ? "active" : ""}
                          >
                            {passed.has(l.id) ? "✓ " : ""}
                            {l.title}
                          </Link>
                        ))}
                      </div>
                      {!allDone && stage.nextTitle && (
                        <div className="between">
                          <Link className="textlink" href={"/learn/" + nextLesson.slug}>
                            Học {nextLesson.title} <ArrowRight size={15} />
                          </Link>
                          <Link
                            className="textlink"
                            href={"/advance/" + encodeURIComponent(nextLesson.slug)}
                          >
                            <ChevronsUp size={16} /> Học vượt {stage.title}
                          </Link>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        ) : items.length ? (
          <div className="panel lessons stack">
            <div className="between">
              <h2 className="row">
                <Route size={20} className="primary" /> {current?.title}
              </h2>
              <strong>
                {completed} / {items.length} bài
              </strong>
            </div>
            <Progress
              aria-label="Tiến độ chặng"
              value={(completed / Math.max(1, items.length)) * 100}
            />
            {next && first && (
              <div className="between" style={{ padding: 14, borderRadius: 14, background: "var(--paper)" }}>
                <div>
                  <b>Bạn đã vững phần này?</b>
                  <p>Làm bài kiểm tra tích lũy để học vượt lên {next.title}.</p>
                </div>
                <Link className="btn alt" href={"/advance/" + first.slug}>
                  <ChevronsUp size={18} /> Học vượt
                </Link>
              </div>
            )}
            {items.map((l, i) => {
              const p = progress.find((x) => x.lessonId === l.id);
              return (
                <details key={l.id} open={i === 0 || p?.status === "STARTED"}>
                  <summary>
                    <span className={passed.has(l.id) ? "number completed" : "number"}>
                      {p?.completedAt ? <Check size={18} /> : i + 1}
                    </span>
                    <span className="grow">
                      {l.title}
                      {p?.status === "ADVANCED" && <small> · Đã vượt</small>}
                    </span>
                    <ChevronDown size={18} />
                  </summary>
                  <p>{l.current?.objectives}</p>
                  <div className="between" style={{ paddingBottom: 14 }}>
                    <small>
                      {l.current?._count.words} từ vựng ·{" "}
                      {l.current?._count.exercises} bài tập
                    </small>
                    <Link className="btn" href={"/learn/" + l.slug}>
                      {p?.completedAt ? "Học lại" : "Vào bài"} <ArrowRight size={17} />
                    </Link>
                  </div>
                </details>
              );
            })}
          </div>
        ) : (
          <Empty
            text="Chưa có bài học công bố cho mục này."
            href="/learn?track=all"
            action="Xem toàn bộ lộ trình"
          />
        )}
      </div>
    </>
  );
}
