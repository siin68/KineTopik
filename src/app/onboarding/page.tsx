import { learner } from "@/server/auth";
import { Brand } from "@/components/common";
import { OnboardingWizard } from "@/features/auth/setup";

export default async function OnboardingPage() {
  await learner("/onboarding");
  return (
    <div className="wrap" style={{ paddingBlock: 24 }}>
      <Brand href="/dashboard" />
      <OnboardingWizard />
    </div>
  );
}
