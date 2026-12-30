import { learner } from "@/server/auth";
import { saved } from "@/server/services/personal";
import { pronunciationList } from "@/server/services/pronunciation";
import { typingList } from "@/server/services/typing-mistakes";
import { Heading } from "@/components/common";
import { LookupTabs } from "@/components/section-tabs";
import { NotebookView } from "@/features/dictionary/notebook";

export default async function NotebookPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await learner("/notebook");
  const { tab } = await searchParams;
  const initialTab =
    tab === "speech" || tab === "typing" ? tab : "saved";

  const [savedWords, speechItems, typingItems] = await Promise.all([
    saved(user.id),
    pronunciationList(user.id),
    typingList(user.id),
  ]);

  return (
    <div className="stack">
      <Heading
        title="Sổ tay cá nhân"
        sub="Quản lý từ yêu thích, danh sách cần sửa phát âm và từ gõ nhầm — có thể đưa thẳng vào Hoa đăng Jinju để luyện lại."
      />
      <LookupTabs active="notebook" />
      <NotebookView
        initialTab={initialTab}
        savedWords={savedWords}
        speechItems={speechItems}
        typingItems={typingItems}
      />
    </div>
  );
}
