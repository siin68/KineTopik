import { notFound, redirect } from "next/navigation";
import { learner } from "@/server/auth";
import { attempt } from "@/server/services/attempts";
import { SessionPlayer } from "@/features/lesson/player";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await learner(`/session/${id}`);
  let view;
  try {
    view = await attempt(user.id, id);
  } catch {
    notFound();
  }
  if (view.done) redirect(`/session/${id}/result`);
  return <SessionPlayer initial={view} />;
}
