import { learner } from "@/server/auth";
import { Heading } from "@/components/common";
import { HangulLab } from "@/features/hangul/lab";

export default async function WritingPage() {
  await learner("/practice/writing");
  return (
    <div className="stack">
      <Heading
        title="Luyện viết nét Hangul & Ghép khối"
        sub="Xem thứ tự nét chuẩn từ trái sang phải, trên xuống dưới và tập tô trực tiếp trên màn hình."
      />
      <HangulLab />
    </div>
  );
}
