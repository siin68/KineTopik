"use client";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="wrap section narrow">
      <div className="panel empty stack">
        <h1>Đã xảy ra lỗi ngoài ý muốn</h1>
        <p>Bạn có thể tải lại trang hoặc quay về Phòng học.</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => reset()}>
            Thử lại
          </button>
          <Link href="/" className="btn outline">
            Trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
