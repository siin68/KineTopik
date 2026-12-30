"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Compass,
  Gamepad2,
  Languages,
  Layers,
  Menu,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Search,
  Settings2,
  Shield,
  SlidersHorizontal,
  UserRound,
  X,
} from "lucide-react";
import { Brand } from "./common";
import { ThemeToggle } from "./providers";
import { Logout } from "@/features/lesson/actions";
import { MediaSettings } from "@/features/lesson/audio";
import type { UserSettings } from "@/generated/prisma/client";
import { ReviewSync } from "@/features/review/sync";

const primaryNav = [
  {
    href: "/dashboard",
    label: "Học",
    icon: Compass,
    matches: ["/dashboard", "/learn"],
  },
  {
    href: "/practice",
    label: "Ôn & Luyện",
    icon: Layers,
    matches: ["/practice", "/review", "/dialogues", "/exams", "/games"],
  },
  {
    href: "/dictionary",
    label: "Tra cứu",
    icon: BookOpen,
    matches: ["/dictionary", "/vocabulary", "/words", "/hangul", "/notebook"],
  },
  {
    href: "/progress",
    label: "Tôi",
    icon: UserRound,
    matches: ["/progress", "/settings"],
  },
] as const;

const quickNav = [
  ["/learn?track=all", "Lộ trình TOPIK", Route],
  ["/hangul", "Hangul & Biến âm", Languages],
  ["/practice/conjugation", "Chia đuôi & Kính ngữ", SlidersHorizontal],
  ["/review", "Ôn thẻ FSRS", Layers],
  ["/games/typing", "Hoa đăng Jinju", Gamepad2],
  ["/notebook", "Sổ tay", NotebookPen],
  ["/settings", "Cài đặt", Settings2],
] as const;

function matchesPath(path: string, prefixes: readonly string[]) {
  return prefixes.some((p) => path === p || path.startsWith(p + "/"));
}

function rememberMenu(name: "sidebar" | "shortcuts", visible: boolean) {
  document.cookie = `kinetopik-${name}=hidden; Path=/; Max-Age=${visible ? 0 : 31536000}; SameSite=Lax`;
}

export function Shell({
  initialSidebar,
  initialShortcuts,
  name,
  admin,
  guest,
  prefs,
  dueCount = 0,
  children,
}: {
  initialSidebar: boolean;
  initialShortcuts: boolean;
  name: string;
  admin: boolean;
  guest: boolean;
  prefs: UserSettings;
  dueCount?: number;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [sidebar, showSidebar] = useState(initialSidebar);
  const [shortcuts] = useState(initialShortcuts);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const sidebarLabel = sidebar ? "Ẩn menu bên trái" : "Hiện menu bên trái";

  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        field.current?.offsetWidth
      ) {
        e.preventDefault();
        field.current.focus();
        field.current.select();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const badgeText = dueCount > 99 ? "99+" : String(dueCount);

  const closeMenu = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
  };

  const navList = (
    <nav className="navgroup" aria-label="Phòng học">
      {primaryNav.map(({ href, label, icon: Icon, matches }) => {
        const active = matchesPath(path, matches);
        return (
          <Link
            key={href}
            aria-current={active ? "page" : undefined}
            onClick={closeMenu}
            className={"navlink " + (active ? "active" : "")}
            href={href}
          >
            <Icon />
            <span className="grow">{label}</span>
            {href === "/practice" && dueCount > 0 && (
              <span className="nav-badge" aria-label={`${dueCount} thẻ đến hạn`}>
                {badgeText}
              </span>
            )}
          </Link>
        );
      })}
      <small>Công cụ tiếng Hàn</small>
      {quickNav.map(([href, label, Icon]) => {
        const base = href.split("?")[0];
        const active = path === base;
        return (
          <Link
            key={href}
            aria-current={active ? "page" : undefined}
            onClick={closeMenu}
            className={"navlink " + (active ? "active" : "")}
            href={href}
          >
            <Icon />
            {label}
          </Link>
        );
      })}
      {admin && (
        <>
          <small>Hệ thống</small>
          <Link
            aria-current={path.startsWith("/admin") ? "page" : undefined}
            onClick={closeMenu}
            className={"navlink " + (path.startsWith("/admin") ? "active" : "")}
            href="/admin"
          >
            <Shield />
            Quản trị
          </Link>
        </>
      )}
      <Logout />
    </nav>
  );

  return (
    <MediaSettings.Provider value={prefs}>
      <div
        data-sidebar={sidebar}
        data-shortcuts={shortcuts}
        style={{ "--ko": prefs.fontSize + "px" } as React.CSSProperties}
      >
        <aside className="sidebar" id="learning-sidebar" inert={!sidebar}>
          <Brand href="/dashboard" />
          {navList}
        </aside>
        <div className="stage">
          <header className="top between">
            <div className="desktop menu-tools">
              <button
                type="button"
                className="icon"
                aria-controls="learning-sidebar"
                aria-expanded={sidebar}
                aria-label={sidebarLabel}
                title={sidebarLabel}
                onClick={() => {
                  showSidebar(!sidebar);
                  rememberMenu("sidebar", !sidebar);
                }}
              >
                {sidebar ? <PanelLeftClose /> : <PanelLeftOpen />}
              </button>
              {!sidebar && (
                <Link className="mobile-brand" href="/dashboard">
                  Kine<b>topik</b>
                </Link>
              )}
            </div>
            <div className="mobile">
              <button
                type="button"
                className="icon"
                aria-label="Mở menu điều hướng"
                onClick={() => dialogRef.current?.showModal()}
              >
                <Menu />
              </button>
              <Link className="mobile-brand" href="/dashboard">
                Kine<b>topik</b>
              </Link>
            </div>
            <search>
              <form action="/dictionary" className="search row">
                <button type="submit" className="icon" aria-label="Tìm từ tiếng Hàn">
                  <Search />
                </button>
                <input
                  ref={field}
                  type="search"
                  name="q"
                  maxLength={100}
                  placeholder="Tìm Hangul, phiên âm, Hán–Việt, nghĩa Việt…"
                  aria-label="Tra từ điển nhanh"
                />
                <kbd aria-hidden="true">Ctrl K</kbd>
              </form>
            </search>
            <div className="row">
              <ThemeToggle />
              {guest ? (
                <Link href="/register" className="textlink">
                  Đăng ký
                </Link>
              ) : (
                <span className="desktop sub">{name}</span>
              )}
              <Link href="/settings" className="avatar" aria-label="Hồ sơ cá nhân">
                {guest ? <UserRound size={20} /> : name.charAt(0).toUpperCase()}
              </Link>
            </div>
          </header>
          <main className="content">
            <ReviewSync userId={prefs.userId} />
            {children}
          </main>
        </div>

        {/* Native accessible modal dialog for mobile navigation (Modern Web Guidance) */}
        <dialog
          ref={dialogRef}
          aria-labelledby="mobile-menu-title"
          style={{
            margin: "auto 0 0 0",
            width: "100%",
            maxWidth: "100%",
            maxHeight: "90dvh",
            borderRadius: "22px 22px 0 0",
            border: "1px solid var(--border)",
            background: "var(--card)",
            color: "var(--foreground)",
            padding: "16px 18px 24px",
          }}
        >
          <div className="between" style={{ marginBottom: 12 }}>
            <h1 id="mobile-menu-title" style={{ fontSize: "1.1rem" }}>
              Menu Kinetopik
            </h1>
            <button
              type="button"
              className="icon"
              aria-label="Đóng menu"
              onClick={closeMenu}
            >
              <X />
            </button>
          </div>
          {navList}
        </dialog>

        <nav
          className="bottom"
          id="learning-shortcuts"
          aria-label="Lối tắt di động"
          hidden={!shortcuts}
        >
          {primaryNav.map(({ href, label, icon: Icon, matches }) => {
            const active = matchesPath(path, matches);
            return (
              <Link
                key={href}
                aria-current={active ? "page" : undefined}
                href={href}
                className={active ? "active" : ""}
              >
                <span className="bottom-icon">
                  <Icon />
                  {href === "/practice" && dueCount > 0 && (
                    <span className="nav-badge bottom-badge">{badgeText}</span>
                  )}
                </span>
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </MediaSettings.Provider>
  );
}
