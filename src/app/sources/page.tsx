import Link from "next/link";
import krdictManifest from "../../../content/krdict/manifest.json";
import koreanAudio from "../../../content/korean-audio.json";
import { Brand } from "@/components/common";
import { coverage } from "@/server/services/catalog";

export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  const cov = await coverage();
  return (
    <main className="wrap section stack">
      <div className="between">
        <Brand />
        <Link href="/dashboard" className="btn alt">
          Vào Phòng học
        </Link>
      </div>
      <h1>Nguồn học liệu, Từ điển mở & Giấy phép</h1>
      <p>
        Kinetopik minh bạch hoàn toàn nguồn dữ liệu, giấy phép phân phối và trạng
        thái đối chiếu kỹ thuật. Không thu thập từ khóa học trả phí hay đề thi có
        bản quyền.
      </p>

      <section className="panel stack">
        <h2>Độ phủ học liệu trên cơ sở dữ liệu hiện tại</h2>
        <div className="three">
          <div className="panel" style={{ background: "var(--paper)" }}>
            <div className="big">{cov.lessons}</div>
            <small>Bài học đã xuất bản</small>
          </div>
          <div className="panel" style={{ background: "var(--paper)" }}>
            <div className="big">{cov.words}</div>
            <small>Từ vựng cốt lõi có biến âm & ví dụ</small>
          </div>
          <div className="panel" style={{ background: "var(--paper)" }}>
            <div className="big">{cov.questions}</div>
            <small>Bài tập tương tác (Nghe/Đọc/Gõ/SOV/Chia đuôi)</small>
          </div>
          <div className="panel" style={{ background: "var(--paper)" }}>
            <div className="big">{cov.examples}</div>
            <small>Câu ví dụ tiếng Hàn riêng biệt</small>
          </div>
          <div className="panel" style={{ background: "var(--paper)" }}>
            <div className="big">{cov.jamos}</div>
            <small>Ký tự Hangul Jamo có nét viết & mẹo khẩu hình</small>
          </div>
          <div className="panel" style={{ background: "var(--paper)" }}>
            <div className="big">{(koreanAudio as number[]).length}</div>
            <small>Tệp âm thanh tiếng Hàn đóng gói cục bộ</small>
          </div>
        </div>
      </section>

      <section className="panel stack">
        <h2>Từ điển tra cứu mở NIKL KRDICT Hàn–Việt</h2>
        <div className="scroll">
          <table>
            <tbody>
              <tr>
                <th scope="row">Tên nguồn</th>
                <td>{krdictManifest.name}</td>
              </tr>
              <tr>
                <th scope="row">Tác giả / Đơn vị</th>
                <td>{krdictManifest.author}</td>
              </tr>
              <tr>
                <th scope="row">Giấy phép</th>
                <td>
                  <a href={krdictManifest.licenseUrl} target="_blank" rel="noreferrer" className="textlink">
                    {krdictManifest.license}
                  </a>
                </td>
              </tr>
              <tr>
                <th scope="row">Quy mô chỉ mục</th>
                <td>
                  {krdictManifest.entries.toLocaleString("vi-VN")} nghĩa ·{" "}
                  {krdictManifest.headwords.toLocaleString("vi-VN")} mục từ Hangul
                </td>
              </tr>
              <tr>
                <th scope="row">SHA-256 tệp đóng gói</th>
                <td><code>{krdictManifest.sha256}</code></td>
              </tr>
              <tr>
                <th scope="row">Thay đổi xử lý</th>
                <td>{krdictManifest.changes}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
