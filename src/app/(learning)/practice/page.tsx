import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  ChevronRight,
  Gamepad2,
  Languages,
  Layers,
  MessagesSquare,
  Mic,
  PenTool,
  Radio,
  SlidersHorizontal,
  Sparkles,
  SquareCheckBig,
  Zap,
} from "lucide-react";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { Heading } from "@/components/common";

export default async function PracticeHub() {
  const user = await learner("/practice");
  const s = await stats(user.id);
  const weakTotal = s.weak.speech + s.weak.typing;

  return (
    <div className="stack">
      <Heading
        title="Ôn & Luyện kỹ năng tiếng Hàn"
        sub="Ưu tiên ôn đúng lúc sắp quên bằng FSRS, sau đó rèn tai phân biệt âm, biến âm, chia đuôi kính ngữ và phản xạ giao tiếp."
      />

      <section className="cols" aria-label="Ưu tiên hôm nay">
        <div
          className="panel stack"
          style={{
            borderColor: s.due > 0 ? "var(--primary)" : "var(--border)",
            background: s.due > 0 ? "var(--tint)" : "var(--card)",
          }}
        >
          <div className="row">
            <span className="skill-icon">
              <Layers />
            </span>
            <div className="grow">
              <h2>{s.due > 0 ? `Ôn ${s.due} thẻ đến hạn` : "Ôn thẻ nhớ lâu FSRS"}</h2>
              <p>
                {s.due > 0
                  ? "Lịch FSRS nhắc đúng thời điểm sắp quên."
                  : "Hôm nay chưa có thẻ đến hạn. Bạn có thể chọn thêm từ để đưa vào lịch ôn."}
              </p>
            </div>
          </div>
          <Link
            href={s.due > 0 ? "/review" : "/vocabulary"}
            className={s.due > 0 ? "btn" : "btn alt"}
          >
            {s.due > 0 ? "Ôn ngay" : "Chọn từ vựng để ôn"} <ArrowRight size={18} />
          </Link>
        </div>

        <div className="panel stack" style={{ background: "var(--mint)" }}>
          <div className="row">
            <span className="skill-icon" style={{ background: "var(--card)", color: "var(--jade)" }}>
              {weakTotal > 0 ? <Mic /> : <Zap />}
            </span>
            <div className="grow">
              <h2>{weakTotal > 0 ? "Vá lỗi nhanh (1 phút)" : "Phản xạ nghe 5 giây"}</h2>
              <p>
                {weakTotal > 0
                  ? `${s.weak.speech} từ cần sửa phát âm · ${s.weak.typing} từ hay gõ nhầm`
                  : "Hôm nay sạch lỗi cũ! Luyện nghe hiểu nhanh không cần dịch thầm."}
              </p>
            </div>
          </div>
          <Link
            href={
              weakTotal > 0
                ? s.weak.speech > 0
                  ? "/notebook?tab=speech"
                  : "/notebook?tab=typing"
                : "/practice/listening?tab=reflex"
            }
            className="btn"
          >
            {weakTotal > 0 ? "Luyện sửa lỗi" : "Bắt đầu 5 giây"} <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <section className="stack" style={{ gap: 12 }}>
        <h2>Giao tiếp · Tai & Miệng</h2>
        <div className="practice-grid">
          <Link className="practice-card" href="/practice/listening?tab=contrast">
            <span className="skill-icon"><AudioLines /></span>
            <div className="grow">
              <b>Phân biệt âm Thường – Căng – Bật hơi & Biến âm</b>
              <small>Luyện tai cặp ㄱ/ㄲ/ㅋ, ㅂ/ㅃ/ㅍ, ㅓ/ㅗ, Batchim và biến âm thực tế</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/dialogues">
            <span className="skill-icon"><MessagesSquare /></span>
            <div className="grow">
              <b>Đóng vai hội thoại A/B & 72 tình huống</b>
              <small>Thực hành giao tiếp đời sống, văn phòng công ty Hàn và nhà máy EPS</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/practice/listening?tab=reflex">
            <span className="skill-icon"><Zap /></span>
            <div className="grow">
              <b>Phản xạ nghe 5 giây</b>
              <small>Nghe ẩn chữ câu thực tế và chọn nghĩa trong 5 giây</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/practice/listening?tab=shadowing">
            <span className="skill-icon"><Radio /></span>
            <div className="grow">
              <b>Nghe nhại rảnh tay (Shadowing)</b>
              <small>Chậm 0.78× → nghỉ nói đuổi → chuẩn 1.0×</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/practice/speaking">
            <span className="skill-icon"><Mic /></span>
            <div className="grow">
              <b>Luyện nói & Tự ghi âm đối chiếu</b>
              <small>Nghe mẫu, ghi âm trực tiếp và lưu từ vấp vào Sổ tay</small>
            </div>
            <ChevronRight size={18} />
          </Link>
        </div>
      </section>

      <section className="stack" style={{ gap: 12 }}>
        <h2>Ngữ pháp, Đọc & Viết Hangul</h2>
        <div className="practice-grid">
          <Link className="practice-card" href="/practice/conjugation">
            <span className="skill-icon" style={{ background: "var(--mint)", color: "var(--jade)" }}>
              <SlidersHorizontal />
            </span>
            <div className="grow">
              <b>Phòng Chia đuôi & Kính ngữ</b>
              <small>-습니다, -아요/어요, quá khứ, kính ngữ & 7 nhóm bất quy tắc</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/practice/reading?tab=smart-reader">
            <span className="skill-icon"><Sparkles /></span>
            <div className="grow">
              <b>Phòng Đọc Thông Minh (54k KRDICT)</b>
              <small>Dán tin nhắn/bài đọc, tự tách tiểu từ & đuôi động từ để tra</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/practice/reading?tab=academic">
            <span className="skill-icon"><BookOpen /></span>
            <div className="grow">
              <b>Đọc hiểu học thuật TOPIK II (Cấp 5–6)</b>
              <small>Đoạn nghị luận song ngữ có ghi chú ngữ pháp văn viết & biến âm</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/hangul">
            <span className="skill-icon"><Languages /></span>
            <div className="grow">
              <b>Hangul 40, Ghép khối, Viết nét & Biến âm</b>
              <small>Tô nét chuẩn thứ tự, ghép Jamo, phân tích [발음] & cầu nối Hán–Hàn</small>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="practice-card" href="/practice/writing">
            <span className="skill-icon"><PenTool /></span>
            <div className="grow">
              <b>Bảng tập viết nét Hangul</b>
              <small>Xem thứ tự nét từng phụ âm/nguyên âm và tự viết trên màn hình</small>
            </div>
            <ChevronRight size={18} />
          </Link>
        </div>
      </section>

      <section className="stack" style={{ gap: 12 }}>
        <h2>Trò chơi & Thi thử TOPIK / EPS</h2>
        <Link href="/games/typing" className="lantern-link">
          <Image
            src="/jinju-lanterns.jpg"
            alt=""
            fill
            sizes="(max-width: 767px) 100vw, 760px"
          />
          <span>
            <b>
              <Gamepad2 size={22} /> Hoa đăng Jinju (Gõ Hangul 2-Beolsik / Latin)
            </b>
            <span>Gõ nhanh từ đã học hoặc bộ Sổ tay trên nền Lễ hội đèn lồng sông Namgang</span>
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
        <Link className="practice-card" href="/exams">
          <span className="skill-icon"><SquareCheckBig /></span>
          <div className="grow">
            <b>Thi thử TOPIK I · EPS-TOPIK · Đánh giá đầu vào</b>
            <small>Đề tổng hợp có đồng hồ máy chủ và tự động lưu từng câu</small>
          </div>
          <ChevronRight size={18} />
        </Link>
      </section>
    </div>
  );
}
