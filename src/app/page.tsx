import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  ChevronDown,
  CircleCheck,
  Languages,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { current } from "@/server/auth";
import { Brand, PhoneticBadge } from "@/components/common";
import { ThemeToggle } from "@/components/providers";
import { Trial } from "@/features/lesson/actions";
import { AudioButton } from "@/features/lesson/audio";
import { WordDeck } from "@/features/lesson/word-deck";
import { catalog, lesson } from "@/server/services/catalog";

const topics = [
  ["topik", "Luyện thi TOPIK I–II"],
  ["daily", "Đời sống Hàn Quốc"],
  ["office", "Văn phòng Hàn"],
  ["factory", "Nhà máy · EPS-TOPIK"],
] as const;

export default async function Home() {
  const [user, sample, lessons] = await Promise.all([
    current(),
    lesson("topik-1-chao-hoi"),
    catalog(),
  ]);

  const words =
    sample?.senses.slice(0, 5).map((s) => ({
      hangul: s.word.hangul,
      pronunciation: s.pronunciation,
      romanization: s.romanization,
      meaningVi: s.meaningVi,
      sinoVi: s.sinoVi,
    })) ?? [];

  return (
    <div className="landing">
      <header className="homebar">
        <div className="wrap between">
          <Brand />
          <nav className="row" aria-label="Trang giới thiệu">
            <Link href="/" aria-current="page">
              Trang chủ
            </Link>
            <a href="#method">Cách học Hàn</a>
            <a href="#paths">Lộ trình</a>
            {sample && <a href="#sample">Bài học mẫu</a>}
            <a href="#faq">Hỏi đáp</a>
          </nav>
          <div className="row">
            <ThemeToggle />
            {user ? (
              <Link className="btn" href="/dashboard">
                Vào học <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="login-link">
                  Đăng nhập
                </Link>
                <Link className="btn register-link" href="/register">
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <Image
            className="landscape"
            src="/gyeongbokgung-hero.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
          />
          <div className="wrap">
            <div className="intro">
              <div className="eyebrow">
                <span /> Tiếng Hàn thiết kế riêng cho người Việt
              </div>
              <h1>
                Học tiếng Hàn
                <br />
                <em>
                  vững từ gốc.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 318 17"
                    preserveAspectRatio="none"
                  >
                    <path
                      fill="currentColor"
                      d="M1 12Q124-8 309 7L302 8 318 10Q180 3 38 15L44 13 7 17Z"
                    />
                  </svg>
                </em>
              </h1>
              <p>
                Từ 40 ký tự Hangul, quy tắc biến âm chuẩn và chia đuôi kính ngữ
                đến luyện thi TOPIK I–II, giao tiếp đời sống, văn phòng và nhà
                máy EPS-TOPIK.
              </p>
              <div className="row">
                {user ? (
                  <Link className="btn" href="/dashboard">
                    Tiếp tục học <ArrowRight size={18} />
                  </Link>
                ) : (
                  <Trial primary next="/onboarding">
                    Bắt đầu miễn phí
                  </Trial>
                )}
                {sample &&
                  (user ? (
                    <Link className="btn outline" href="/learn/topik-1-chao-hoi">
                      Học thử ngay
                    </Link>
                  ) : (
                    <Trial next="/learn/topik-1-chao-hoi">Học thử ngay</Trial>
                  ))}
              </div>
              {!user && (
                <small>
                  <CircleCheck size={16} /> Học thử ngay không cần tạo tài khoản ·
                  Tích hợp từ điển 54.600 mục NIKL KRDICT
                </small>
              )}
            </div>
            <WordDeck cards={words} />
          </div>
        </section>

        <section id="method" className="wrap section" style={{ paddingBottom: 16 }}>
          <div className="eyebrow">
            <span /> Điều chỉnh sư phạm chuyên sâu cho tiếng Hàn
          </div>
          <h2 style={{ marginTop: 8 }}>4 công cụ lõi giúp người Việt học tiếng Hàn nhanh gấp đôi</h2>
          <div className="pillars">
            <div className="panel stack" style={{ padding: 20, gap: 10 }}>
              <span className="skill-icon"><Languages /></span>
              <h3>Hangul 40 & Biến âm [발음]</h3>
              <p>
                Tự động phân tích nối âm, mũi hóa, căng âm, bật hơi hóa trên mọi
                câu (vd: <strong lang="ko">한국어 [한구거]</strong>,{" "}
                <strong lang="ko">감사합니다 [감사함니다]</strong>).
              </p>
            </div>
            <div className="panel stack" style={{ padding: 20, gap: 10 }}>
              <span className="skill-icon" style={{ background: "var(--mint)", color: "var(--jade)" }}><AudioLines /></span>
              <h3>Luyện tai 3 bậc phụ âm</h3>
              <p>
                Phân biệt chuẩn âm Thường – Căng – Bật hơi (ㄱ/ㄲ/ㅋ, ㅂ/ㅃ/ㅍ),
                nguyên âm ㅓ/ㅗ · ㅡ/ㅜ và 7 đại diện Batchim.
              </p>
            </div>
            <div className="panel stack" style={{ padding: 20, gap: 10 }}>
              <span className="skill-icon" style={{ background: "var(--sand)", color: "var(--amber)" }}><SlidersHorizontal /></span>
              <h3>Chia đuôi & Kính ngữ tự động</h3>
              <p>
                Chuyển tức thì 6 mức lịch sự (-습니다, -아요/어요, quá khứ, kính ngữ)
                và giải thích rõ 7 nhóm bất quy tắc ㅂ/ㄷ/ㅅ/르/으/ㅎ/ㄹ.
              </p>
            </div>
            <div className="panel stack" style={{ padding: 20, gap: 10 }}>
              <span className="skill-icon" style={{ background: "var(--dancheong-soft)", color: "var(--dancheong)" }}><BookOpen /></span>
              <h3>Cầu nối Hán–Hàn & 54k KRDICT</h3>
              <p>
                Gắn âm Hán–Việt cho từ gốc Hán–Hàn (학교 · Học hiệu, 안전 · An toàn)
                cùng Phòng Đọc tự tách tiểu từ & đuôi động từ.
              </p>
            </div>
          </div>
        </section>

        <section id="paths" className="wrap paths">
          <div className="between">
            <h2>Khám phá lộ trình</h2>
            {user ? (
              <Link href="/learn?track=all" className="textlink">
                Xem tất cả <ArrowRight size={18} />
              </Link>
            ) : (
              <Trial next="/learn?track=all" link>
                Xem tất cả <ArrowRight size={18} />
              </Trial>
            )}
          </div>
          <div className="topics">
            {topics.map(([key, title]) => {
              const count = lessons.filter(
                (x) => x.unit.course.track === key,
              ).length;
              if (!count) return null;
              const href = "/learn?track=" + key;
              const content = (
                <>
                  <span className={"topic-art " + key} aria-hidden="true">
                    <Image src="/topics.jpg" width={320} height={320} alt="" />
                  </span>
                  <span className="topic-name">{title}</span>
                  <span className="topic-count">{count} bài học</span>
                  <span className="topic-arrow">
                    <ArrowUpRight size={19} />
                  </span>
                </>
              );
              return user ? (
                <Link key={key} href={href} className="topic">
                  {content}
                </Link>
              ) : (
                <Trial key={key} card next={href}>
                  {content}
                </Trial>
              );
            })}
          </div>
        </section>

        {sample && (
          <section className="wrap preview" id="sample">
            <div>
              <div className="eyebrow">
                <Volume2 size={18} /> Nghe, xem biến âm và nhắc lại
              </div>
              <h2>{sample.title}</h2>
              <p>{sample.objectives}</p>
              {user ? (
                <Link href="/learn/topik-1-chao-hoi" className="btn">
                  Vào bài học <ArrowRight size={18} />
                </Link>
              ) : (
                <Trial next="/learn/topik-1-chao-hoi" primary>
                  Học bài này
                </Trial>
              )}
            </div>
            <div className="stack">
              {sample.body.examples.slice(0, 2).map((x) => (
                <div className="panel between" key={x.text}>
                  <div>
                    <h3 lang="ko">{x.text}</h3>
                    <div className="row" style={{ gap: 8, marginTop: 4 }}>
                      <strong>{x.romanization}</strong>
                      <PhoneticBadge
                        written={x.text}
                        pronounced={x.pronunciation}
                      />
                    </div>
                    <p>{x.translationVi}</p>
                  </div>
                  <AudioButton text={x.text} />
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="faq" className="wrap section faq">
          <h2>Câu hỏi thường gặp</h2>
          {[
            [
              "Mình chưa biết bảng chữ cái Hangul, bắt đầu từ đâu?",
              "Chọn “Chưa biết Hangul” khi thiết lập lộ trình. Bạn sẽ học 3 bài nền tảng (10 nguyên âm, phụ âm Thường–Căng–Bật hơi, Batchim & 5 quy tắc biến âm) kết hợp bảng tập viết 40 Jamo trước khi vào TOPIK 1.",
            ],
            [
              "Tại sao tiếng Hàn cần máy phân tích Biến âm [발음]?",
              "Trong tiếng Hàn, cách viết và cách đọc thực tế thường khác nhau (ví dụ: 감사합니다 đọc là [감사함니다], 한국어 đọc là [한구거]). Kinetopik tự động hiển thị [발음] và giải thích luật biến âm ngay trên từng câu.",
            ],
            [
              "Mình không có bộ gõ tiếng Hàn trên máy tính thì có luyện gõ được không?",
              "Được! Trò chơi Hoa đăng Jinju và bài tập gõ tích hợp sẵn bàn phím ảo Hangul 2-Beolsik tự ghép khối ngay bằng phím QWERTY, đồng thời có chế độ gõ phiên âm Latin cho người mới.",
            ],
            [
              "Học liệu và từ điển lấy từ nguồn nào?",
              "Từ điển tra cứu 54.606 mục sử dụng trực tiếp NIKL KRDICT Hàn–Việt của Viện Ngôn ngữ Quốc gia Hàn Quốc (CC BY-SA 2.0 KR). Xem chi tiết phiên bản và mã băm SHA-256 tại trang Nguồn học liệu.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>

      <footer className="wrap between">
        <Brand />
        <Link href="/sources">Nguồn học liệu, KRDICT & Giấy phép</Link>
      </footer>
    </div>
  );
}
