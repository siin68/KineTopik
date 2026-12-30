import { learner } from "@/server/auth";
import { listAdmin } from "@/server/services/admin";
import { Heading } from "@/components/common";
import { AdminImports } from "@/features/admin/imports";

export default async function AdminImportsPage() {
  const user = await learner("/admin/imports");
  const data = await listAdmin(user, {});
  return (
    <div className="stack">
      <Heading
        title="Nhập kho từ vựng CSV / JSON"
        sub="Kiểm tra lỗi từng dòng qua Dry-run trước khi Commit vào bản nháp hoặc Rollback."
      />
      <AdminImports
        role={user.role}
        batches={data.batches.map((b) => ({
          id: b.id,
          status: b.status,
          createdAt: b.createdAt.toISOString(),
          source: {
            attribution: b.source.attribution,
            license: b.source.license,
          },
        }))}
      />
    </div>
  );
}
