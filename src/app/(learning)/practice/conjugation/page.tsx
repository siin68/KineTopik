import { learner } from "@/server/auth";
import { Heading } from "@/components/common";
import { ConjugationLab } from "@/features/conjugation/lab";

export default async function ConjugationPage() {
  await learner("/practice/conjugation");
  return (
    <div className="stack">
      <Heading
        title="Phòng luyện Chia đuôi & Kính ngữ tiếng Hàn"
        sub="Làm chủ 6 mức lịch sự (-습니다/ㅂ니다, -아요/어요, quá khứ, tương lai, kính ngữ -(으)세요) và toàn bộ 7 nhóm bất quy tắc."
      />
      <ConjugationLab />
    </div>
  );
}
