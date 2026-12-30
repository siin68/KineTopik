import { learner } from "@/server/auth";
import { Heading } from "@/components/common";
import { SettingsPanel } from "@/features/auth/settings";

export default async function SettingsPage() {
  const user = await learner("/settings");
  return (
    <div className="narrow stack">
      <Heading
        title="Cài đặt cá nhân"
        sub="Điều chỉnh mục tiêu tiếng Hàn, hiển thị biến âm [발음], gốc Hán–Việt, tốc độ đọc và sao lưu dữ liệu."
      />
      <SettingsPanel prefs={user.settings} guest={user.guest} />
    </div>
  );
}
