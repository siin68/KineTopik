import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap section narrow">
      <div className="panel empty stack">
        <h1>Không tìm thấy trang này</h1>
        <p>Đường dẫn bạn mở không tồn tại hoặc học liệu đã được di chuyển.</p>
        <Link href="/dashboard" className="btn">
          Về Phòng học
        </Link>
      </div>
    </main>
  );
}
