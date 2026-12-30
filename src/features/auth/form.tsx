"use client";
import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { api, message } from "@/lib/client";
import { Trial } from "@/features/lesson/actions";

export function AuthForm({
  action,
  next,
  googleEnabled,
}: {
  action: "login" | "register" | "recovery";
  next: string;
  googleEnabled: boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (action === "login") {
        const res = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });
        if (res?.error) {
          setErr("Email hoặc mật khẩu chưa đúng.");
          setBusy(false);
          return;
        }
        window.location.href = next;
        return;
      }
      if (action === "register") {
        const res = await api<{ code: string }>("register", {
          name,
          email,
          password,
        });
        setRecoveryCode(res.code);
        await signIn("credentials", { email, password, redirect: false });
        setBusy(false);
        return;
      }
      const res = await api<{ code: string }>("recovery", {
        email,
        password,
        code,
      });
      setRecoveryCode(res.code);
      setBusy(false);
    } catch (e) {
      setErr(message(e));
      setBusy(false);
    }
  }

  if (recoveryCode) {
    return (
      <div className="auth-form stack">
        <h1>Lưu mã khôi phục một lần</h1>
        <p>
          Hãy sao chép mã dưới đây vào nơi an toàn. Bạn cần mã này nếu quên mật
          khẩu (ứng dụng không dùng email gửi mã).
        </p>
        <div
          className="panel"
          style={{
            fontFamily: "monospace",
            wordBreak: "break-all",
            background: "var(--paper)",
          }}
        >
          {recoveryCode}
        </div>
        <button
          type="button"
          className="btn outline"
          onClick={() => {
            void navigator.clipboard.writeText(recoveryCode);
            toast.success("Đã sao chép mã khôi phục.");
          }}
        >
          <Copy size={18} /> Sao chép mã khôi phục
        </button>
        <Link
          href={action === "recovery" ? "/login" : next}
          className="btn"
        >
          {action === "recovery" ? "Đăng nhập lại" : "Vào Phòng học"}
        </Link>
      </div>
    );
  }

  return (
    <form className="auth-form stack" onSubmit={onSubmit}>
      <div className="auth-title">
        <h1>
          {action === "login"
            ? "Chào mừng trở lại"
            : action === "register"
              ? "Tạo tài khoản Kinetopik"
              : "Khôi phục mật khẩu"}
        </h1>
        <p>
          {action === "login"
            ? "Tiếp tục lộ trình tiếng Hàn & lịch ôn FSRS của bạn."
            : action === "register"
              ? "Lưu tiến độ từ phiên học thử và đồng bộ trên nhiều thiết bị."
              : "Nhập email, mã khôi phục đã lưu và mật khẩu mới."}
        </p>
      </div>

      {err && <p role="alert">{err}</p>}

      {action === "register" && (
        <label htmlFor="auth-name">
          Tên hiển thị
          <input
            id="auth-name"
            name="name"
            autoComplete="name"
            required
            maxLength={64}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ví dụ: Minh Anh"
          />
        </label>
      )}

      <label htmlFor="auth-email">
        Email
        <input
          id="auth-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ban@example.com"
        />
      </label>

      {action === "recovery" && (
        <label htmlFor="auth-code">
          Mã khôi phục
          <input
            id="auth-code"
            name="code"
            required
            minLength={20}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Dán mã 48 ký tự đã lưu…"
          />
        </label>
      )}

      <label htmlFor="auth-pwd">
        {action === "recovery" ? "Mật khẩu mới (ít nhất 10 ký tự)" : "Mật khẩu (ít nhất 10 ký tự)"}
        <div className="password">
          <input
            id="auth-pwd"
            name="password"
            type={showPwd ? "text" : "password"}
            autoComplete={
              action === "login" ? "current-password" : "new-password"
            }
            required
            minLength={10}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className="icon"
            aria-pressed={showPwd}
            aria-label={showPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            onClick={() => setShowPwd((v) => !v)}
          >
            {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </label>

      {action === "login" && (
        <Link href="/recovery" className="textlink forgot">
          Quên mật khẩu? Dùng mã khôi phục
        </Link>
      )}

      <button type="submit" className="btn" disabled={busy}>
        {busy
          ? "Đang xử lý…"
          : action === "login"
            ? "Đăng nhập"
            : action === "register"
              ? "Tạo tài khoản"
              : "Đặt lại mật khẩu"}
      </button>

      {googleEnabled && action !== "recovery" && (
        <>
          <div className="separator">hoặc</div>
          <button
            type="button"
            className="btn outline google"
            onClick={() => signIn("google", { callbackUrl: next })}
          >
            Tiếp tục với Google
          </button>
        </>
      )}

      {action !== "recovery" && (
        <>
          <div className="separator">học thử nhanh</div>
          <Trial next={next}>Học thử không cần tài khoản</Trial>
        </>
      )}

      <p className="switch-auth" style={{ textAlign: "center" }}>
        {action === "login" ? (
          <>
            Chưa có tài khoản?{" "}
            <Link href="/register" className="textlink">
              Đăng ký ngay
            </Link>
          </>
        ) : (
          <>
            Đã có tài khoản?{" "}
            <Link href="/login" className="textlink">
              Đăng nhập
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
