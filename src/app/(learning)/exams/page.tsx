import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { Heading } from "@/components/common";
import { Begin } from "@/features/lesson/actions";
import { Timer } from "lucide-react";

export default async function ExamsPage() {
  await learner("/exams");
  const exams = await db.exam.findMany({
    where: { status: "PUBLISHED" },
    include: { _count: { select: { items: true } } },
    orderBy: { id: "asc" },
  });

  return (
    <div className="stack">
      <Heading
        title="Thi thử TOPIK · EPS & Đánh giá đầu vào"
        sub="Đồng hồ tính theo máy chủ, tự lưu từng câu trả lời và chấm điểm ngay khi nộp bài."
      />
      <div className="cols">
        {exams.map((exam) => (
          <article className="panel stack" key={exam.id}>
            <div className="between">
              <span className="level-pill">{exam.level}</span>
              <small className="row" style={{ gap: 4 }}>
                <Timer size={15} /> {Math.round(exam.durationSeconds / 60)} phút
              </small>
            </div>
            <h2>{exam.title}</h2>
            <p>
              {exam._count.items} câu hỏi tổng hợp · {exam.standardVersion}
            </p>
            <div className="row">
              <Begin
                examId={exam.id}
                mode="exam"
                label="Thi tính giờ"
              />
              <Begin
                examId={exam.id}
                mode="practice"
                alt
                label="Luyện không giới hạn giờ"
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
