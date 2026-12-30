import { learner } from "@/server/auth";
import { listAdmin } from "@/server/services/admin";
import { Heading } from "@/components/common";
import { AdminWorkbench } from "@/features/admin/workbench";

export default async function AdminPage() {
  const user = await learner("/admin");
  const data = await listAdmin(user, {});
  return (
    <div className="stack">
      <Heading
        title="Bàn biên tập & Kiểm duyệt học liệu"
        sub={`Quyền hiện tại: ${user.role}. Quy trình chuẩn: Bản nháp (DRAFT) → Gửi duyệt (PENDING) → Duyệt (APPROVED) → Xuất bản (PUBLISHED).`}
      />
      <AdminWorkbench
        role={user.role}
        revisions={data.rows.map((r) => ({
          ...r,
          updatedAt: r.updatedAt.toISOString(),
        }))}
        sources={data.sources.map((s) => ({
          id: s.id,
          revision: s.revision,
          license: s.license,
        }))}
      />
    </div>
  );
}
