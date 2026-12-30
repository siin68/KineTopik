import Link from "next/link";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { Heading } from "@/components/common";
import { labels, type Prompt } from "@/features/lesson/model";

export default async function ProgressPage() {
  const user = await learner("/progress");
  const s = await stats(user.id, 30);

  return (
    <div className="stack">
      <Heading
        title="Tiến độ học tiếng Hàn"
        sub="Thống kê 30 ngày gần nhất về độ nhớ dài hạn FSRS, độ chính xác từng kỹ năng và lịch sử làm bài."
      >
        <Link href="/settings" className="btn outline">
          Cài đặt hồ sơ
        </Link>
      </Heading>

      <div className="three">
        <div className="panel">
          <div className="big">{s.streak} ngày</div>
          <small>Chuỗi học liên tiếp</small>
        </div>
        <div className="panel">
          <div className="big">{s.done.length} bài</div>
          <small>Bài học đã hoàn thành ({s.advanced.length} đã vượt)</small>
        </div>
        <div className="panel">
          <div className="big">{s.mastered} / {s.encountered}</div>
          <small>Từ đã nhớ lâu FSRS / Đã gặp</small>
        </div>
      </div>

      <section className="panel stack">
        <h2>Độ chính xác theo kỹ năng (lần trả lời đầu tiên · 30 ngày)</h2>
        {Object.keys(s.skills).length === 0 ? (
          <p>Hoàn thành bài tập đầu tiên để xem phân tích kỹ năng của bạn.</p>
        ) : (
          <div className="cols">
            {Object.entries(s.skills).map(([type, row]) => {
              const pct = Math.round((100 * row.correct) / Math.max(1, row.total));
              return (
                <div
                  key={type}
                  className="panel between"
                  style={{ padding: 14, background: "var(--paper)" }}
                >
                  <div>
                    <strong>{labels[type as Prompt["type"]] ?? type}</strong>
                    <small style={{ display: "block" }}>
                      {row.correct}/{row.total} câu đúng
                    </small>
                  </div>
                  <span className="chip">{pct}%</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel stack">
        <h2>Lịch sử phiên học & thi gần đây</h2>
        {s.history.length === 0 ? (
          <p>Chưa có phiên nào hoàn tất.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Bài học / Đề thi</th>
                  <th scope="col">Điểm</th>
                  <th scope="col">Thời gian</th>
                  <th scope="col">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {s.history.map((h) => (
                  <tr key={h.id}>
                    <td>{h.lesson?.title ?? h.exam?.title ?? "Phiên học"}</td>
                    <td><strong>{h.score ?? "—"}%</strong></td>
                    <td>
                      {h.submittedAt
                        ? new Intl.DateTimeFormat("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(h.submittedAt)
                        : "—"}
                    </td>
                    <td>
                      <Link href={`/session/${h.id}/result`} className="textlink">
                        Xem lại
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
