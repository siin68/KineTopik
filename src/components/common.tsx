import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="Kinetopik trang chủ">
      <span aria-hidden="true" />
      Kine<b>topik</b>
    </Link>
  );
}

export function Heading({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="heading between">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Empty({
  text,
  href = "/learn?track=all",
  action = "Mở lộ trình",
}: {
  text: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="panel empty stack">
      <p>{text}</p>
      <Link href={href} className="btn">
        {action} <ArrowRight size={18} />
      </Link>
    </div>
  );
}

export function PhoneticBadge({
  written,
  pronounced,
  show = true,
}: {
  written: string;
  pronounced: string;
  show?: boolean;
}) {
  if (!show || !pronounced || pronounced === written) return null;
  return (
    <span className="phon-badge" title="Biến âm tiếng Hàn thực tế">
      Đọc: <span lang="ko">[{pronounced}]</span>
    </span>
  );
}

export function SinoBadge({
  hanja,
  sinoVi,
  show = true,
}: {
  hanja?: string | null;
  sinoVi?: string | null;
  show?: boolean;
}) {
  if (!show || (!hanja && !sinoVi)) return null;
  return (
    <span className="sino-pill" title="Từ gốc Hán–Hàn (Hán–Việt)">
      {hanja ? `${hanja} · ` : ""}
      {sinoVi}
    </span>
  );
}
