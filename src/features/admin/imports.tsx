"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, notify } from "@/lib/client";
import { ALLOWED_LICENSES } from "@/lib/validation";

type BatchRow = {
  id: string;
  status: string;
  createdAt: string;
  source: { attribution: string; license: string };
};

export function AdminImports({
  role,
  batches,
}: {
  role: string;
  batches: BatchRow[];
}) {
  const router = useRouter();
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [url, setUrl] = useState("https://krdict.korean.go.kr/vie/mainAction");
  const [revision] = useState("2026.12");
  const [license, setLicense] = useState<string>(ALLOWED_LICENSES[2]);
  const [attribution, setAttribution] = useState("NIKL KRDICT · CC BY-SA 2.0 KR");
  const [content, setContent] = useState(
    "hangul,hanja,sinoVi,meaningVi,pos,tag,level\n도서관,圖書館,Đồ thư quán,thư viện,Danh từ,topik,1",
  );
  const [busy, setBusy] = useState(false);

  async function dryRun(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ batchId: string; validCount: number }>(
        "admin/imports/dry-run",
        {
          format,
          content,
          source: { url, revision, license, attribution },
        },
      );
      toast.success(`Dry-run hợp lệ: ${res.validCount} từ (lô ${res.batchId}).`);
      router.refresh();
    } catch (err) {
      notify(err);
    } finally {
      setBusy(false);
    }
  }

  async function act(batchId: string, op: "commit" | "rollback") {
    setBusy(true);
    try {
      await api(`admin/imports/${batchId}/${op}`, {});
      toast.success(`Đã thực hiện ${op} cho lô ${batchId}.`);
      router.refresh();
    } catch (err) {
      notify(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <form className="panel stack" onSubmit={dryRun}>
        <h2>Nhập học liệu CSV / JSON (Dry-run kiểm định)</h2>
        <div className="cols">
          <label>
            Định dạng
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "csv" | "json")}
            >
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </label>
          <label>
            Giấy phép
            <select value={license} onChange={(e) => setLicense(e.target.value)}>
              {ALLOWED_LICENSES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            URL nguồn (HTTPS)
            <input required value={url} onChange={(e) => setUrl(e.target.value)} />
          </label>
          <label>
            Phiên bản & Ghi công
            <input
              required
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
            />
          </label>
        </div>
        <label>
          Nội dung CSV / JSON (tối đa 2.000 dòng)
          <textarea
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
        <button type="submit" className="btn" disabled={busy}>
          Chạy kiểm tra Dry-run
        </button>
      </form>

      <section className="panel stack">
        <h2>Các lô đã nhập ({batches.length})</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Mã lô</th>
                <th scope="col">Nguồn</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id}>
                  <td><code>{b.id.slice(0, 10)}</code></td>
                  <td>{b.source.attribution} ({b.source.license})</td>
                  <td><span className="chip">{b.status}</span></td>
                  <td>
                    {role === "ADMIN" && (
                      <div className="row" style={{ gap: 6 }}>
                        {b.status === "STAGED" && (
                          <button type="button" className="btn" disabled={busy} onClick={() => act(b.id, "commit")}>
                            Commit (tạo nháp)
                          </button>
                        )}
                        {b.status === "COMMITTED" && (
                          <button type="button" className="btn outline" disabled={busy} onClick={() => act(b.id, "rollback")}>
                            Rollback
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
