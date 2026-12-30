import Link from "next/link";
import academic from "../../../../../content/academic.json";
import { learner } from "@/server/auth";
import { Heading, PhoneticBadge } from "@/components/common";
import { SmartReader } from "@/features/work/smart-reader";
import { AudioButton } from "@/features/lesson/audio";

export default async function ReadingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await learner("/practice/reading");
  const { tab = "smart-reader" } = await searchParams;
  const passages = Object.entries(academic);

  return (
    <div className="stack">
      <Heading
        title="Đọc hiểu & Phòng Đọc Thông Minh"
        sub="Tách tiểu từ và đuôi động từ tự động trên kho 54.606 mục KRDICT Hàn–Việt, hoặc luyện đọc đoạn nghị luận TOPIK II."
      />
      <nav className="section-tabs" aria-label="Chế độ đọc hiểu">
        <Link
          href="/practice/reading?tab=smart-reader"
          aria-current={tab !== "academic" ? "page" : undefined}
        >
          Phòng Đọc Thông Minh (54k KRDICT)
        </Link>
        <Link
          href="/practice/reading?tab=academic"
          aria-current={tab === "academic" ? "page" : undefined}
        >
          Đọc hiểu TOPIK II (Cấp 5–6)
        </Link>
      </nav>

      {tab === "academic" ? (
        <div className="stack">
          {passages.map(([slug, p]) => (
            <article className="panel stack" key={slug}>
              <div className="between">
                <div>
                  <span className="level-pill">{p.level}</span>
                  <h2 style={{ marginTop: 6 }}>{p.title}</h2>
                </div>
                <AudioButton text={p.text} label="Nghe cả đoạn" />
              </div>
              <p lang="ko" style={{ fontSize: "1.18rem", color: "var(--foreground)", lineHeight: 1.9 }}>
                {p.text}
              </p>
              <PhoneticBadge written={p.text} pronounced={p.pronunciation} />
              <details>
                <summary>Xem bản dịch tiếng Việt & Phân tích ngữ pháp TOPIK II</summary>
                <div className="stack" style={{ paddingBottom: 14 }}>
                  <p style={{ color: "var(--foreground)" }}>{p.translationVi}</p>
                  <ul className="stack" style={{ gap: 6, paddingLeft: 18 }}>
                    {p.notes.map((n) => (
                      <li key={n}><small>{n}</small></li>
                    ))}
                  </ul>
                </div>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <SmartReader />
      )}
    </div>
  );
}
