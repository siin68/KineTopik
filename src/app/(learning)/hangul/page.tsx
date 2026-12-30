import { learner } from "@/server/auth";
import { Heading } from "@/components/common";
import { LookupTabs } from "@/components/section-tabs";
import { HangulLab } from "@/features/hangul/lab";

export default async function HangulPage() {
  await learner("/hangul");
  return (
    <div className="stack">
      <Heading
        title="Hangul 40, Ghép khối & Biến âm tiếng Hàn"
        sub="Học chuẩn 40 Jamo theo nguyên lý khẩu hình, tô thứ tự nét, ghép khối âm tiết, phân tích biến âm [발음] và nhớ nhanh qua gốc Hán–Hàn."
      />
      <LookupTabs active="hangul" />
      <HangulLab />
    </div>
  );
}
