"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, notify } from "@/lib/client";

type RevRow = {
  id: string;
  entity: string;
  status: string;
  version: number;
  author: string;
  reviewer: string | null;
  data: unknown;
  updatedAt: string;
};

export function AdminWorkbench({
  role,
  revisions,
  sources,
}: {
  role: string;
  revisions: RevRow[];
  sources: { id: string; revision: string; license: string }[];
}) {
  const router = useRouter();
  const [hangul, setHangul] = useState("");
  const [meaningVi, setMeaningVi] = useState("");
  const [sinoVi, setSinoVi] = useState("");
  const [level, setLevel] = useState("1");
  const [sourceId] = useState(sources[0]?.id ?? "");
  const [roleEmail, setRoleEmail] = useState("");
  const [newRole, setNewRole] = useState("EDITOR");
  const [busy, setBusy] = useState(false);

  async function createWordDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!hangul.trim() || !meaningVi.trim()) return;
    setBusy(true);
    try {
      await api("admin/words", {
        data: {
          hangul: hangul.trim(),
          meaningVi: meaningVi.trim(),
          sinoVi: sinoVi.trim(),
          pos: "Danh từ",
          tag: "topik",
          level,
          sourceId,
        },
      });
      toast.success("Đã tạo bản nháp từ vựng mới.");
      setHangul("");
      setMeaningVi("");
      setSinoVi("");
      router.refresh();
    } catch (err) {
      notify(err);
    } finally {
      setBusy(false);
    }
  }

  async function transition(rev: RevRow, action: string) {
    setBusy(true);
    try {
      await api(`admin/${rev.entity}/${rev.id}/${action}`, {
        expectedVersion: rev.version,
      });
      toast.success(`Đã chuyển trạng thái (${action}).`);
      router.refresh();
    } catch (err) {
      notify(err);
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("admin/roles", { email: roleEmail, role: newRole }, "PATCH");
      toast.success(`Đã cập nhật quyền ${newRole} cho ${roleEmail}.`);
      setRoleEmail("");
    } catch (err) {
      notify(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <form className="panel stack" onSubmit={createWordDraft}>
        <h2>Soạn bản nháp từ tiếng Hàn mới</h2>
        <div className="cols">
          <label>
            Từ Hangul
            <input
              required
              value={hangul}
              onChange={(e) => setHangul(e.target.value)}
              placeholder="Ví dụ: 도서관"
            />
          </label>
          <label>
            Nghĩa tiếng Việt
            <input
              required
              value={meaningVi}
              onChange={(e) => setMeaningVi(e.target.value)}
              placeholder="Ví dụ: thư viện"
            />
          </label>
          <label>
            Âm Hán–Việt (tùy chọn)
            <input
              value={sinoVi}
              onChange={(e) => setSinoVi(e.target.value)}
              placeholder="Ví dụ: Đồ thư quán"
            />
          </label>
          <label>
            Cấp TOPIK
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              {["1", "2", "3", "4", "5", "6"].map((l) => (
                <option key={l} value={l}>
                  TOPIK {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className="btn" disabled={busy || !sourceId}>
          Lưu bản nháp (DRAFT)
        </button>
      </form>

      <section className="panel stack">
        <h2>Hàng chờ kiểm duyệt ({revisions.length})</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Loại</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Phiên bản</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {revisions.map((r) => (
                <tr key={r.id}>
                  <td>{r.entity}</td>
                  <td><span className="chip">{r.status}</span></td>
                  <td>v{r.version}</td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      {r.status === "DRAFT" && (
                        <button type="button" className="btn outline" disabled={busy} onClick={() => transition(r, "review")}>
                          Gửi duyệt
                        </button>
                      )}
                      {r.status === "PENDING" && (role === "REVIEWER" || role === "ADMIN") && (
                        <>
                          <button type="button" className="btn alt" disabled={busy} onClick={() => transition(r, "approve")}>
                            Duyệt
                          </button>
                          <button type="button" className="btn outline" disabled={busy} onClick={() => transition(r, "reject")}>
                            Trả lại
                          </button>
                        </>
                      )}
                      {r.status === "APPROVED" && role === "ADMIN" && (
                        <button type="button" className="btn" disabled={busy} onClick={() => transition(r, "publish")}>
                          Xuất bản
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {role === "ADMIN" && (
        <form className="panel stack" onSubmit={changeRole}>
          <h2>Phân quyền tài khoản (ADMIN)</h2>
          <div className="row">
            <input
              type="email"
              required
              className="grow"
              value={roleEmail}
              onChange={(e) => setRoleEmail(e.target.value)}
              placeholder="Email tài khoản đã đăng ký…"
            />
            <select value={newRole} onChange={(e) => setNewRole(e.target.value)}>
              {["LEARNER", "EDITOR", "REVIEWER", "ADMIN"].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button type="submit" className="btn" disabled={busy}>
              Cấp quyền
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
