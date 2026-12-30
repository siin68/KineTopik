import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Gamepad2, RotateCcw, X } from "lucide-react";
import { learner } from "@/server/auth";
import { attempt } from "@/server/services/attempts";
import { Begin } from "@/features/lesson/actions";

export default async function SessionResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await learner(`/session/${id}/result`);
  let view;
  try {
    view = await attempt(user.id, id);
  } catch {
    notFound();
  }

  const wrongCount = view.items.filter((i) => i.feedback?.correct === false).length;

  return (
    <main className="narrow stack" style={{ paddingBlock: 36, paddingInline: 18 }}>
      <section className="panel stack" style={{ textAlign: "center", alignItems: "center" }}>
        <div className="eyebrow">
          <span /> Hoàn thành phiên học
        </div>
        <h1>{view.title}</h1>
        <div className="big" style={{ fontSize: "3.2rem", color: "var(--primary)" }}>
          {view.score ?? 100}%
        </div>
        <p>
          {view.slug
            ? "Toàn bộ từ mới của bài đã được tự động đưa vào lịch ôn FSRS!"
            : "Điểm số đã được ghi nhận vào lịch sử tiến độ."}
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/dashboard" className="btn">
            Về Phòng học <ArrowRight size={18} />
          </Link>
          {view.slug && wrongCount > 0 && (
            <Begin
              lessonId={view.slug}
              mode="errors"
              previous={view.id}
              alt
              label={`Làm lại ${wrongCount} câu sai`}
            />
          )}
          <Link href="/games/typing" className="btn outline">
            <Gamepad2 size={18} /> Chơi Hoa đăng Jinju
          </Link>
        </div>
      </section>

      <section className="panel stack">
        <h2>Chi tiết từng câu ({view.items.length})</h2>
        {view.items.map((item, idx) => {
          const ok = item.feedback?.correct;
          return (
            <div className="line" key={item.id}>
              <span
                className="number"
                style={{
                  background: ok === false ? "var(--dancheong-soft)" : "var(--mint)",
                  color: ok === false ? "var(--dancheong)" : "var(--jade)",
                }}
              >
                {ok === false ? <X size={16} /> : <Check size={16} />}
              </span>
              <div className="grow">
                <strong>
                  Câu {idx + 1}: {item.prompt.question}
                </strong>
                {item.prompt.cue && (
                  <div lang="ko" style={{ fontWeight: 600 }}>
                    {item.prompt.cue}
                  </div>
                )}
                {item.feedback && (
                  <>
                    <p style={{ color: "var(--foreground)" }}>
                      Đáp án: <strong>{item.feedback.solution}</strong>
                    </p>
                    <small>{item.feedback.explanation}</small>
                  </>
                )}
              </div>
            </div>
          );
        })}
        <Link href="/learn?track=all" className="textlink">
          <RotateCcw size={16} /> Quay lại Lộ trình học
        </Link>
      </section>
    </main>
  );
}
