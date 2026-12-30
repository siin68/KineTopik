"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import {
  ArrowRight,
  Heart,
  Layers,
  LogOut,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { api, notify } from "@/lib/client";
import { purge } from "./local";

export function Trial({
  next = "/dashboard",
  primary,
  link,
  card,
  children,
}: {
  next?: string;
  primary?: boolean;
  link?: boolean;
  card?: boolean;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  async function start() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await signIn("credentials", {
        guest: "true",
        redirect: false,
      });
      if (res?.error) {
        toast.error("Không khởi tạo được phiên học thử.");
        setBusy(false);
        return;
      }
      window.location.href = next;
    } catch {
      toast.error("Không kết nối được máy chủ.");
      setBusy(false);
    }
  }
  const className = card
    ? "topic"
    : link
      ? "textlink"
      : primary
        ? "btn"
        : "btn outline";
  return (
    <button type="button" className={className} disabled={busy} onClick={start}>
      {!card && !link && !primary && <Play size={16} />}
      {children}
      {primary && <ArrowRight size={18} />}
    </button>
  );
}

export function Begin({
  lessonId,
  examId,
  mode,
  previous,
  label,
  alt,
}: {
  lessonId?: string;
  examId?: string;
  mode?: "lesson" | "practice" | "listen" | "read" | "exam" | "errors";
  previous?: string;
  label: string;
  alt?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    if (busy) return;
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>("attempts", {
        lessonId,
        examId,
        mode,
        previous,
      });
      router.push("/session/" + id);
    } catch (e) {
      notify(e);
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      className={alt ? "btn alt" : "btn"}
      disabled={busy}
      onClick={go}
    >
      {busy ? "Đang mở…" : label} <ArrowRight size={18} />
    </button>
  );
}

export function Enroll({
  ids,
  label = "Thêm tất cả vào lịch ôn FSRS",
}: {
  ids: string[];
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  async function add() {
    if (busy || !ids.length) return;
    setBusy(true);
    try {
      await api("me/notebooks", { action: "enroll", ids });
      toast.success(`Đã thêm ${ids.length} thẻ vào hàng chờ ôn FSRS.`);
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" className="btn alt" disabled={busy} onClick={add}>
      <Layers size={18} />
      {busy ? "Đang thêm…" : label}
    </button>
  );
}

export function SaveWordButton({
  senseId,
  initialSaved = false,
}: {
  senseId: string;
  initialSaved?: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      if (saved) {
        await api(`me/saved-words/${senseId}`, { confirm: true }, "DELETE");
        setSaved(false);
        toast.info("Đã bỏ khỏi Sổ tay yêu thích.");
      } else {
        await api(`me/saved-words/${senseId}`, {}, "POST");
        setSaved(true);
        toast.success("Đã lưu vào Sổ tay yêu thích.");
      }
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className="icon save-word"
      aria-pressed={saved}
      aria-label={saved ? "Bỏ yêu thích" : "Lưu vào Sổ tay"}
      title={saved ? "Bỏ yêu thích" : "Lưu vào Sổ tay"}
      disabled={busy}
      onClick={toggle}
    >
      <Heart size={18} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

export function Logout() {
  async function leave() {
    await purge().catch(() => {});
    await signOut({ callbackUrl: "/" });
  }
  return (
    <button
      type="button"
      className="navlink"
      style={{ marginTop: "auto" }}
      onClick={leave}
    >
      <LogOut size={18} />
      Đăng xuất
    </button>
  );
}
