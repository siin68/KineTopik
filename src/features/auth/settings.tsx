"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Download, Save, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { UserSettings } from "@/generated/prisma/client";
import { api, download, notify } from "@/lib/client";
import { goals, type Goal } from "@/lib/validation";

export function SettingsPanel({
  prefs,
  guest,
}: {
  prefs: UserSettings;
  guest: boolean;
}) {
  const router = useRouter();
  const [dailyGoalMinutes, setDailyGoal] = useState(prefs.dailyGoalMinutes);
  const [newLimit, setNewLimit] = useState(prefs.newLimit);
  const [audioRate, setAudioRate] = useState(prefs.audioRate);
  const [fontSize, setFontSize] = useState(prefs.fontSize);
  const [showRomanization, setShowRoman] = useState(prefs.showRomanization);
  const [showPhonetics, setShowPhon] = useState(prefs.showPhonetics);
  const [showSinoVi, setShowSino] = useState(prefs.showSinoVi);
  const [selectedGoals, setSelectedGoals] = useState<Goal[]>(
    prefs.goals.length ? (prefs.goals as Goal[]) : ["Giao tiếp"],
  );
  const [busy, setBusy] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  function toggleGoal(g: Goal) {
    setSelectedGoals((prev) => {
      if (prev.includes(g)) {
        return prev.length > 1 ? prev.filter((x) => x !== g) : prev;
      }
      return [...prev, g];
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(
        "me/settings",
        {
          dailyGoalMinutes,
          newLimit,
          audioRate,
          fontSize,
          showRomanization,
          showPhonetics,
          showSinoVi,
          goals: selectedGoals,
        },
        "PATCH",
      );
      toast.success("Đã lưu cài đặt học tiếng Hàn.");
      router.refresh();
    } catch (err) {
      notify(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleExport() {
    try {
      const data = await api("me/export");
      download(
        `kinetopik-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(data, null, 2),
      );
      toast.success("Đã tải tệp sao lưu cá nhân.");
    } catch (e) {
      notify(e);
    }
  }

  async function handleRestore(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      await api("me/restore", parsed, "POST");
      toast.success("Đã khôi phục cài đặt và sổ tay thành công.");
      router.refresh();
    } catch (e) {
      notify(e);
    }
  }

  async function handleDelete() {
    try {
      await api("me/account", { confirm: deleteText }, "DELETE");
      toast.success("Đã xóa tài khoản.");
      await signOut({ callbackUrl: "/" });
    } catch (e) {
      notify(e);
    }
  }

  return (
    <div className="stack">
      <form className="panel stack" onSubmit={save}>
        <h2 id="goals">Mục tiêu & Lộ trình ưu tiên</h2>
        <div className="rail" role="group" aria-label="Chọn mục tiêu học tiếng Hàn">
          {goals.map((g) => (
            <button
              key={g}
              type="button"
              className={selectedGoals.includes(g) ? "active" : ""}
              aria-pressed={selectedGoals.includes(g)}
              onClick={() => toggleGoal(g)}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="cols">
          <label>
            Mục tiêu mỗi ngày
            <select
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
            >
              {[10, 15, 30, 45].map((m) => (
                <option key={m} value={m}>
                  {m} phút / ngày
                </option>
              ))}
            </select>
          </label>
          <label>
            Thẻ mới FSRS tối đa mỗi ngày
            <input
              type="range"
              min={5}
              max={20}
              value={newLimit}
              onChange={(e) => setNewLimit(Number(e.target.value))}
            />
            <small>{newLimit} thẻ mới / ngày</small>
          </label>
        </div>

        <div className="cols">
          <label>
            Tốc độ phát âm tiếng Hàn ({audioRate.toFixed(1)}×)
            <input
              type="range"
              min={0.7}
              max={1.2}
              step={0.1}
              value={audioRate}
              onChange={(e) => setAudioRate(Number(e.target.value))}
            />
          </label>
          <label>
            Cỡ chữ Hangul ({fontSize}px)
            <input
              type="range"
              min={36}
              max={76}
              step={4}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
            />
          </label>
        </div>

        <fieldset className="stack" style={{ border: 0, padding: 0, gap: 10 }}>
          <legend style={{ fontWeight: 600, marginBottom: 4 }}>
            Hiển thị hỗ trợ đặc thù tiếng Hàn
          </legend>
          <label className="row" style={{ gap: 10 }}>
            <input
              type="checkbox"
              checked={showPhonetics}
              onChange={(e) => setShowPhon(e.target.checked)}
            />
            <span>Hiện huy hiệu biến âm thực tế [발음] (ví dụ: 한국어 → [한구거])</span>
          </label>
          <label className="row" style={{ gap: 10 }}>
            <input
              type="checkbox"
              checked={showSinoVi}
              onChange={(e) => setShowSino(e.target.checked)}
            />
            <span>Hiện gốc từ Hán–Hàn & âm Hán–Việt (ví dụ: 學校 · Học hiệu)</span>
          </label>
          <label className="row" style={{ gap: 10 }}>
            <input
              type="checkbox"
              checked={showRomanization}
              onChange={(e) => setShowRoman(e.target.checked)}
            />
            <span>Hiện phiên âm Latin (tắt dần khi bạn đã đọc thành thạo Hangul!)</span>
          </label>
        </fieldset>

        <button type="submit" className="btn" disabled={busy}>
          <Save size={18} /> {busy ? "Đang lưu…" : "Lưu thay đổi"}
        </button>
      </form>

      <section className="panel stack">
        <h2>Sao lưu & Dữ liệu cá nhân</h2>
        <div className="row">
          <button type="button" className="btn outline" onClick={handleExport}>
            <Download size={18} /> Xuất dữ liệu JSON
          </button>
          <label className="btn outline" style={{ display: "inline-flex", gap: 8 }}>
            <Upload size={18} /> Nhập lại từ JSON
            <input
              type="file"
              accept="application/json"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleRestore(f);
              }}
            />
          </label>
        </div>
      </section>

      {!guest && (
        <section className="panel stack" style={{ borderColor: "var(--dancheong)" }}>
          <h2 style={{ color: "var(--dancheong)" }}>Xóa tài khoản vĩnh viễn</h2>
          <p>
            Toàn bộ lịch ôn FSRS, sổ tay và tiến độ bài học sẽ bị xóa. Nhập{" "}
            <strong>XÓA</strong> để xác nhận.
          </p>
          <div className="row">
            <input
              type="text"
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              placeholder='Gõ "XÓA" để xác nhận'
              aria-label="Nhập XÓA để xác nhận xóa tài khoản"
            />
            <button
              type="button"
              className="btn warn"
              disabled={deleteText !== "XÓA"}
              onClick={handleDelete}
            >
              <Trash2 size={18} /> Xóa tài khoản
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
