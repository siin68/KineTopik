"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { api, notify } from "@/lib/client";
import { goals, goalTracks, type Goal } from "@/lib/validation";

export function OnboardingWizard() {
  const router = useRouter();
  const [selectedGoals, setSelectedGoals] = useState<Goal[]>(["Giao tiếp"]);
  const [knownHangul, setKnownHangul] = useState(false);
  const [minutes, setMinutes] = useState<10 | 15 | 30 | 45>(15);
  const [busy, setBusy] = useState(false);

  function toggleGoal(g: Goal) {
    setSelectedGoals((prev) =>
      prev.includes(g)
        ? prev.length > 1
          ? prev.filter((x) => x !== g)
          : prev
        : [...prev, g],
    );
  }

  async function finish() {
    if (busy) return;
    setBusy(true);
    try {
      const primaryTrack = knownHangul
        ? goalTracks[selectedGoals[0]]
        : "hangul";
      await api(
        "me/settings",
        {
          goals: selectedGoals,
          knownHangul,
          track: primaryTrack,
          dailyGoalMinutes: minutes,
          showRomanization: !knownHangul,
          onboarding: 4,
        },
        "PATCH",
      );
      router.push(knownHangul ? "/dashboard" : "/learn/hangul-nguyen-am");
    } catch (e) {
      notify(e);
      setBusy(false);
    }
  }

  return (
    <div className="narrow panel stack" style={{ marginBlock: 32 }}>
      <div className="eyebrow">
        <span /> Cá nhân hóa lộ trình tiếng Hàn
      </div>
      <h1>Chào mừng đến với Kinetopik!</h1>
      <p>
        Chọn mục tiêu và trình độ hiện tại để ứng dụng sắp xếp đúng bài học đầu
        tiên cho bạn.
      </p>

      <div className="stack" style={{ gap: 10 }}>
        <h2>1. Bạn học tiếng Hàn để làm gì?</h2>
        <div className="cols">
          {goals.map((g) => {
            const active = selectedGoals.includes(g);
            return (
              <button
                key={g}
                type="button"
                className="option"
                aria-pressed={active}
                onClick={() => toggleGoal(g)}
              >
                <span className="number">{active ? <Check size={16} /> : "+"}</span>
                <span>{g}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="stack" style={{ gap: 10 }}>
        <h2>2. Bạn đã đọc được bảng chữ cái Hangul chưa?</h2>
        <div className="cols">
          <button
            type="button"
            className="option"
            aria-pressed={!knownHangul}
            onClick={() => setKnownHangul(false)}
          >
            <span className="number">A</span>
            <div>
              <strong>Chưa biết hoặc mới làm quen</strong>
              <small style={{ display: "block" }}>
                Bắt đầu từ 40 ký tự Hangul, ghép khối & biến âm vàng
              </small>
            </div>
          </button>
          <button
            type="button"
            className="option"
            aria-pressed={knownHangul}
            onClick={() => setKnownHangul(true)}
          >
            <span className="number">B</span>
            <div>
              <strong>Đã đọc được chữ Hangul</strong>
              <small style={{ display: "block" }}>
                Vào thẳng lộ trình TOPIK / Giao tiếp / Công việc & ẩn bớt Latin
              </small>
            </div>
          </button>
        </div>
      </div>

      <div className="stack" style={{ gap: 10 }}>
        <h2>3. Thời gian học mục tiêu mỗi ngày</h2>
        <div className="rail">
          {([10, 15, 30, 45] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={minutes === m ? "active" : ""}
              onClick={() => setMinutes(m)}
            >
              {m} phút / ngày
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="btn" disabled={busy} onClick={finish}>
        {busy ? "Đang thiết lập…" : "Bắt đầu hành trình học tiếng Hàn"}{" "}
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
