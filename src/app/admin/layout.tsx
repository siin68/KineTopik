import Link from "next/link";
import { redirect } from "next/navigation";
import { learner } from "@/server/auth";
import { Brand } from "@/components/common";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await learner("/admin");
  if (user.guest || user.role === "LEARNER") redirect("/dashboard");
  return (
    <div className="wrap section stack">
      <header className="between">
        <Brand href="/dashboard" />
        <nav className="row" aria-label="Quản trị Kinetopik">
          <Link href="/admin" className="textlink">Biên tập & Duyệt</Link>
          <Link href="/admin/imports" className="textlink">Nhập học liệu</Link>
          <Link href="/dashboard" className="btn outline">Về Phòng học</Link>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
