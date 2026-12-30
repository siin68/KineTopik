import { cookies } from "next/headers";
import { learner } from "@/server/auth";
import { due } from "@/server/services/reviews";
import { Shell } from "@/components/shell";

export default async function LearningLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, store] = await Promise.all([learner(), cookies()]);
  const queue = await due(user.id);
  const initialSidebar = store.get("kinetopik-sidebar")?.value !== "hidden";
  const initialShortcuts = store.get("kinetopik-shortcuts")?.value !== "hidden";

  return (
    <Shell
      initialSidebar={initialSidebar}
      initialShortcuts={initialShortcuts}
      name={user.name || "Bạn"}
      admin={user.role !== "LEARNER"}
      guest={user.guest}
      prefs={user.settings}
      dueCount={queue.length}
    >
      {children}
    </Shell>
  );
}
