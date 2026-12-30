import { notFound } from "next/navigation";
import { learner } from "@/server/auth";
import { advancePage } from "@/server/services/advance";
import { AdvanceChallenge } from "@/features/lesson/advance";

export default async function AdvancePageRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await learner(`/advance/${slug}`);
  const page = await advancePage(user.id, decodeURIComponent(slug));
  if (!page) notFound();
  return <AdvanceChallenge page={page} />;
}
