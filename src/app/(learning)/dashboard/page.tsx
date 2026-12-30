import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  ChevronsUp,
  Flame,
  Gamepad2,
  Languages,
  Layers,
  LibraryBig,
  Mic,
  Route,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { catalog } from "@/server/services/catalog";
import { Progress } from "@/components/ui/progress";
import { Empty, Heading } from "@/components/common";
import { StudyTabs } from "@/components/section-tabs";
import { tracks } from "@/lib/validation";
import { learningPlan } from "@/lib/learning-plan";
import { unifiedRoadmap } from "@/lib/stages";

export default async function Dashboard() {
  const user = await learner();
  const [s, lessons] = await Promise.all([stats(user.id), catalog()]);
  const { paths, next } = learningPlan(
    lessons,
    user.settings,
    s.done,
    s.open?.lesson?.lessonId,
    s.advanced,
    s.advance?.status === "PASSED" ? s.advance.target : undefined,
  );
  const fullPath = unifiedRoadmap(lessons);
  const passedSlugs = new Set([...s.done, ...s.advanced]);
  const activeStageIdx = Math.max(
    0,
    fullPath.findIndex((st) => st.items.some((l) => !passedSlugs.has(l.slug))),
  );
  const activeStage = fullPath[activeStageIdx];
  const activeStageNext =
    activeStage?.items.find((l) => !passedSlugs.has(l.slug)) ??
    activeStage?.items[0];
  const totalPassed = lessons.filter((l) => passedSlugs.has(l.slug)).length;

  const day = s.calendar.at(-1)!;
  const today = Math.floor(day.seconds / 60);
  const goal = user.settings.dailyGoalMinutes;
  const percent = Math.min(100, Math.floor((100 * day.seconds) / (60 * goal)));
  const date = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(day.date));

  return (
    <>
      <Heading
        title={"Chào " + (user.guest ? "bạn" : user.name || "bạn") + "!"}
        sub={
          user.guest
            ? "Bạn đang học thử. Đăng ký miễn phí để lưu tiến độ và lịch ôn FSRS trên mọi thiết bị."
            : percent === 100
              ? "Bạn đã hoàn thành mục tiêu hôm nay! Dành vài phút chơi Hoa đăng Jinju hoặc ôn thẻ khó nhé."
              : `Còn ${Math.max(0, goal - today)} phút nữa để hoàn thành mục tiêu tiếng Hàn hôm nay.`
        }
      >
        <time className="today" dateTime={day.date}>
          <CalendarDays size={18} />
          {date}
        </time>
      </Heading>
      <StudyTabs active="today" />

      <div className="split dashboard">
        <div className="stack">
          {next || s.open ? (
            <div className="banner stack">
              <div className="eyebrow">
                <span />
                {s.open
                  ? "Đang học dở"
                  : "Bài tiếp theo · " + next?.unit.course.title}
              </div>
              <h2>{s.open?.lesson?.title ?? next?.title}</h2>
              <p>
                {s.open
                  ? "Tiếp tục từ câu " + (s.open.cursor + 1)
                  : `${next?.current?._count.words ?? 10} từ mới · ${next?.current?._count.exercises ?? 12} bài tập tương tác`}
              </p>
              <Link
                className="btn"
                href={s.open ? "/session/" + s.open.id : "/learn/" + next?.slug}
              >
                {s.open ? "Tiếp tục học" : "Vào bài học"} <ArrowRight size={18} />
              </Link>
            </div>
          ) : (
            <Empty
              text="Bạn đã hoàn thành các bài trong kế hoạch hiện tại."
              action="Khám phá toàn bộ lộ trình"
            />
          )}

          {s.due > 0 && (
            <Link className="panel row review-link" href="/review">
              <span className="skill-icon">
                <Layers />
              </span>
              <div className="grow">
                <h3>Ôn thẻ FSRS hôm nay</h3>
                <p>{s.due} thẻ đến hạn ôn đúng thời điểm sắp quên.</p>
              </div>
              <span className="textlink">
                Ôn ngay <ChevronRight size={18} />
              </span>
            </Link>
          )}

          {s.weak.speech + s.weak.typing > 0 && (
            <Link
              className="panel row review-link"
              href={
                s.weak.speech > 0
                  ? "/notebook?tab=speech"
                  : "/notebook?tab=typing"
              }
            >
              <span className="skill-icon" style={{ background: "var(--dancheong-soft)", color: "var(--dancheong)" }}>
                <Mic />
              </span>
              <div className="grow">
                <h3>Vá lỗ hổng nhanh (1 phút)</h3>
                <p>
                  {[
                    s.weak.speech > 0 ? `${s.weak.speech} từ cần sửa phát âm` : "",
                    s.weak.typing > 0 ? `${s.weak.typing} từ hay gõ nhầm` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span className="textlink">
                Luyện ngay <ChevronRight size={18} />
              </span>
            </Link>
          )}

          {/* Quick Korean Labs */}
          <div className="cols">
            <Link href="/hangul" className="panel row">
              <span className="skill-icon"><Languages /></span>
              <div className="grow">
                <h3>Hangul 40 & Biến âm</h3>
                <small>Ghép khối, tô nét & phân tích [발음]</small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link href="/practice/conjugation" className="panel row">
              <span className="skill-icon" style={{ background: "var(--mint)", color: "var(--jade)" }}>
                <SlidersHorizontal />
              </span>
              <div className="grow">
                <h3>Chia đuôi & Kính ngữ</h3>
                <small>-습니다, -아요/어요 & 7 bất quy tắc</small>
              </div>
              <ChevronRight size={18} />
            </Link>
          </div>

          <Link href="/games/typing" className="lantern-link">
            <Image
              src="/jinju-lanterns.jpg"
              alt=""
              fill
              sizes="(max-width: 767px) 100vw, 760px"
            />
            <span>
              <b>
                <Gamepad2 size={22} /> Hoa đăng Jinju
              </b>
              <span>Gõ nhanh Hangul 2-Beolsik hoặc Latin để thắp đèn sông Namgang</span>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>

          {activeStage && activeStageNext && (
            <section className="panel stack" aria-label="Chặng hiện tại trên lộ trình">
              <div className="between">
                <div>
                  <small>
                    Chặng {activeStageIdx + 1}/{fullPath.length} · {activeStage.phase}
                  </small>
                  <h2>{activeStage.title}</h2>
                </div>
                <strong>
                  {totalPassed}/{lessons.length} bài
                </strong>
              </div>
              <Progress
                aria-label="Tiến độ toàn lộ trình"
                value={(100 * totalPassed) / Math.max(1, lessons.length)}
              />
              <div className="rail">
                {activeStage.items.map((l) => (
                  <Link
                    key={l.id}
                    href={"/learn/" + l.slug}
                    className={passedSlugs.has(l.slug) ? "active" : ""}
                  >
                    {s.done.includes(l.slug)
                      ? "✓ "
                      : s.advanced.includes(l.slug)
                        ? "≫ "
                        : ""}
                    {l.title}
                  </Link>
                ))}
              </div>
              <div className="between">
                <Link className="textlink" href="/learn?track=all">
                  Xem toàn bộ lộ trình <ArrowRight size={16} />
                </Link>
                {activeStage.nextTitle && (
                  <Link
                    className="textlink"
                    href={"/advance/" + encodeURIComponent(activeStageNext.slug)}
                  >
                    <ChevronsUp size={16} /> Học vượt chặng này
                  </Link>
                )}
              </div>
            </section>
          )}

          <section className="panel stack" aria-label="Kế hoạch cá nhân">
            <div className="between">
              <h2>Kế hoạch của bạn</h2>
              <Link className="textlink" href="/settings#goals">
                Chỉnh sửa <ChevronRight size={16} />
              </Link>
            </div>
            {paths.map((path) => {
              const href = path.next
                ? "/learn/" + path.next.slug
                : "/learn?track=" + path.track;
              return (
                <Link
                  key={path.track}
                  href={href}
                  className="panel row"
                  style={{ padding: 14, background: "var(--paper)" }}
                >
                  <span className="skill-icon"><Route size={20} /></span>
                  <div className="grow">
                    <div className="between">
                      <b>
                        {path.goal ?? tracks[path.track as keyof typeof tracks]}
                      </b>
                      <small>
                        {path.completed}/{path.total} bài
                      </small>
                    </div>
                    <p style={{ fontSize: "0.86rem" }}>
                      {path.next ? path.next.title : "Đã hoàn thành · Xem lại"}
                    </p>
                    <Progress
                      aria-label={path.goal ?? path.track}
                      value={(path.completed / Math.max(1, path.total)) * 100}
                    />
                  </div>
                  <ChevronRight size={18} />
                </Link>
              );
            })}
          </section>
        </div>

        <aside className="stack">
          <section className="panel stack">
            <div className="between">
              <h3 className="row">
                <Target size={20} className="primary" /> Mục tiêu ngày
              </h3>
              <Link className="textlink" href="/settings">
                Điều chỉnh
              </Link>
            </div>
            <div className="row goal-content">
              <div
                className="goal-ring"
                role="progressbar"
                aria-label="Mục tiêu ngày"
                aria-valuenow={percent}
                style={{ "--percent": percent + "%" } as React.CSSProperties}
              >
                <b>{percent}%</b>
              </div>
              <div className="grow">
                <div>
                  <span className="big">{today}</span> / {goal} phút
                </div>
                <small>
                  {percent === 100 ? "Đã đạt mục tiêu!" : "Thời gian học hôm nay"}
                </small>
              </div>
            </div>
          </section>

          <section className="panel stack">
            <h3 className="row">
              <Flame size={20} style={{ color: "var(--dancheong)" }} />
              {s.streak ? `${s.streak} ngày học liên tiếp` : "Bảy ngày gần nhất"}
            </h3>
            <div className="week">
              {s.calendar.map((c) => (
                <div
                  key={c.date}
                  className={c.count ? "active" : ""}
                  title={c.date}
                  aria-current={day.date === c.date ? "date" : undefined}
                >
                  <span>{Number(c.date.slice(-2))}</span>
                  {c.count ? <Check size={15} aria-label="Đã học" /> : "–"}
                </div>
              ))}
            </div>
            <Link className="textlink" href="/progress">
              Xem biểu đồ tiến độ <ChevronRight size={18} />
            </Link>
          </section>

          <section className="panel stack">
            <h3 className="row">
              <LibraryBig size={20} className="primary" /> Vốn từ tiếng Hàn
            </h3>
            <div className="vocab-stats">
              <p>
                <b>{s.encountered}</b>Đã gặp trong bài
              </p>
              <p>
                <b>{s.mastered}</b>Đã nhớ lâu (FSRS)
              </p>
            </div>
            <Link className="textlink" href="/dictionary">
              Mở Từ điển 54k & Sổ tay <ChevronRight size={18} />
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}
