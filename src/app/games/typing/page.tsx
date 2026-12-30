import { learner } from "@/server/auth";
import { gameLobby } from "@/server/services/typing";
import { JinjuTypingGame } from "@/features/typing/game";

export default async function TypingGamePage({
  searchParams,
}: {
  searchParams: Promise<{ set?: string }>;
}) {
  const user = await learner("/games/typing");
  const { set } = await searchParams;
  const lobby = await gameLobby(user.id);
  return <JinjuTypingGame initialLobby={lobby} initialSetId={set} />;
}
