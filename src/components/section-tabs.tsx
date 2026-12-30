import Link from "next/link";

export function StudyTabs({ active }: { active: "today" | "all" | "tracks" }) {
  const items = [
    ["today", "/dashboard", "Hôm nay"],
    ["all", "/learn?track=all", "Lộ trình trọn bộ"],
    ["tracks", "/learn", "Theo mục tiêu"],
  ] as const;
  return (
    <nav className="section-tabs" aria-label="Khu vực học">
      {items.map(([id, href, label]) => (
        <Link
          key={id}
          href={href}
          aria-current={active === id ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function LookupTabs({
  active,
}: {
  active: "dictionary" | "hangul" | "vocabulary" | "notebook";
}) {
  const items = [
    ["dictionary", "/dictionary", "Từ điển Hàn–Việt (54k)"],
    ["hangul", "/hangul", "Hangul 40 & Biến âm"],
    ["vocabulary", "/vocabulary", "Kho từ giáo trình"],
    ["notebook", "/notebook", "Sổ tay cá nhân"],
  ] as const;
  return (
    <nav className="section-tabs" aria-label="Khu vực tra cứu">
      {items.map(([id, href, label]) => (
        <Link
          key={id}
          href={href}
          aria-current={active === id ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
