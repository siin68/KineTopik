import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { current } from "@/server/auth";
import { googleCredentials } from "@/server/auth/google";
import { Brand } from "@/components/common";
import { ThemeToggle } from "@/components/providers";
import { AuthForm } from "@/features/auth/form";
import { safeReturn } from "@/lib/validation";

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ action: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { action } = await params;
  if (!["login", "register", "recovery"].includes(action)) notFound();
  const q = await searchParams;
  const next = safeReturn(q.next);
  const user = await current();
  if (user && !user.guest && action !== "recovery") redirect(next);

  return (
    <div className="auth">
      <div className="auth-scene">
        <Image
          src="/jinju-lanterns.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
        />
        <div>
          <p lang="ko">천 리 길도 한 걸음부터.</p>
          <p>
            Hành trình ngàn dặm bắt đầu từ bước chân đầu tiên — học đều mỗi ngày
            15 phút với lịch ôn FSRS khoa học.
          </p>
        </div>
      </div>
      <main className="auth-main">
        <div className="between">
          <Brand />
          <ThemeToggle />
        </div>
        <AuthForm
          action={action as "login" | "register" | "recovery"}
          next={next}
          googleEnabled={!!googleCredentials()}
        />
      </main>
    </div>
  );
}
