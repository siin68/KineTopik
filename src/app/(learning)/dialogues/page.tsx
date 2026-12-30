import rawLessons from "../../../../content/lessons.json";
import speaking from "../../../../content/speaking.json";
import { learner } from "@/server/auth";
import { Heading } from "@/components/common";
import { ConversationStudio } from "@/features/work/conversation";

export default async function DialoguesPage() {
  await learner("/dialogues");
  return (
    <div className="stack">
      <Heading
        title="Luyện giao tiếp & Đóng vai hội thoại"
        sub="Đóng vai A/B qua 24 hội thoại thực tế và rèn phản xạ 72 tình huống đời sống, văn phòng, nhà máy."
      />
      <ConversationStudio
        lessons={rawLessons.map((l) => ({
          slug: l.slug,
          title: l.title,
          track: l.track,
          examples: l.examples,
        }))}
        scenarios={speaking}
      />
    </div>
  );
}
