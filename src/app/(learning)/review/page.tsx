import { learner } from "@/server/auth";
import { due } from "@/server/services/reviews";
import { Heading } from "@/components/common";
import { ReviewCards } from "@/features/review/cards";

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string }>;
}) {
  const user = await learner("/review");
  const { book } = await searchParams;
  const cards = await due(user.id, book);

  return (
    <div className="stack">
      <Heading
        title="Ôn tập FSRS"
        sub="Lịch ôn tập giãn cách khoa học (FSRS 5) nhắc từ đúng thời điểm sắp quên."
      />
      <ReviewCards initialCards={cards} userId={user.id} />
    </div>
  );
}
