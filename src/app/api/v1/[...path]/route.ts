import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import pino from "pino";
import { current } from "@/server/auth";
import { createAccount, resetPassword } from "@/server/auth/accounts";
import { db } from "@/server/repositories/db";
import {
  attempt,
  begin,
  navigate,
  recordAnswer,
  submit,
} from "@/server/services/attempts";
import {
  jamoDetail,
  coverage,
  lesson,
  search,
  word,
} from "@/server/services/catalog";
import {
  activity,
  preferences,
  exportData,
  forget,
  notebook,
  books,
  save,
  restorePersonal,
} from "@/server/services/personal";
import { rate, due } from "@/server/services/reviews";
import { stats } from "@/server/services/stats";
import { gameLobby, getRound, play, starter } from "@/server/services/typing";
import { advancePage, playAdvance } from "@/server/services/advance";
import { memoryAction } from "@/server/services/memory";
import {
  pronunciationResult,
  pronunciationList,
} from "@/server/services/pronunciation";
import { analyzeKoreanText } from "@/server/services/krdict";
import { check, Problem, permit, throttle } from "@/server/services/security";

const logger = pino({ redact: ["password", "token", "audio", "answer"] });
const noStore = { "Cache-Control": "private, no-store" };

async function payload(req: NextRequest) {
  if (req.method === "GET") return {};
  const origin = req.headers.get("origin");
  if (origin) {
    const allowed = new Set<string>([new URL(req.url).origin]);
    if (process.env.AUTH_URL) {
      try {
        allowed.add(new URL(process.env.AUTH_URL).origin);
      } catch {}
    }
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const proto = req.headers.get("x-forwarded-proto") || "https";
    if (host) allowed.add(`${proto}://${host}`);
    check(allowed.has(origin), 403, "Nguồn gửi không hợp lệ.");
  }
  check(
    req.headers.get("content-type")?.split(";")[0] === "application/json" &&
      req.headers.get("x-kinetopik") === "1",
    403,
    "Yêu cầu thiếu xác thực.",
  );
  const ceiling =
    req.nextUrl.pathname.includes("/imports") ||
    req.nextUrl.pathname.endsWith("/restore")
      ? 2_000_000
      : 100_000;
  const reader = req.body?.getReader();
  if (!reader) return {};
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    check(size <= ceiling, 400, "Tệp quá lớn.");
    chunks.push(value);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new Problem(400, "JSON không hợp lệ.");
  }
}

async function execute(req: NextRequest, path: string[]) {
  const method = req.method;
  const [root, key, op, extra] = path;
  const q = Object.fromEntries(req.nextUrl.searchParams);
  const body = await payload(req);
  const route = method + " " + path.join("/");

  if (route === "GET health") {
    await db.$queryRaw`SELECT 1`;
    return { ok: true, app: "Kinetopik" };
  }
  if (route === "POST register" || route === "POST recovery") {
    await throttle("signup", 35);
    if (root === "recovery") return resetPassword(body);
    const prior = await current();
    return createAccount(body, prior?.guest ? prior.id : undefined);
  }
  if (route === "GET courses")
    return db.course.findMany({ where: { status: "PUBLISHED" } });
  if (method === "GET" && root === "courses" && key && op === "units")
    return db.unit.findMany({
      where: {
        courseId: key,
        status: "PUBLISHED",
        course: { status: "PUBLISHED" },
      },
      orderBy: { position: "asc" },
    });
  if (route === "GET words") return search(q);
  if (method === "GET" && key && !op) {
    if (root === "words") return word(key);
    if (root === "jamo") return jamoDetail(decodeURIComponent(key));
    if (root === "lessons") return lesson(key);
  }

  const user = await current();
  check(user, 401, "Phiên đã hết hạn. Hãy đăng nhập lại.");
  const uid = user.id;

  if (route === "POST me/pronunciation") return pronunciationResult(uid, body);
  if (route === "GET me/pronunciation") return pronunciationList(uid);
  if (route === "POST me/memory") return memoryAction(uid, body);
  if (route === "POST reader/analyze") {
    await throttle("reader:" + uid, 30);
    const { text } = z
      .object({ text: z.string().trim().min(1).max(1200) })
      .strict()
      .parse(body);
    return analyzeKoreanText(text);
  }
  if (route === "POST me/advance") return playAdvance(uid, body);
  if (method === "GET" && root === "me" && key === "advance" && op && !extra)
    return advancePage(uid, op);
  if (route === "GET me/typing") return gameLobby(uid);
  if (route === "GET me/typing/starter") return starter();
  if (route === "POST me/typing") return play(uid, body);
  if (method === "GET" && root === "me" && key === "typing" && op && !extra)
    return getRound(uid, op);
  if (route === "POST tutor") {
    check(!user.guest, 403);
    return (await import("@/server/services/tutor")).tutor(uid, body);
  }
  if (root === "admin") {
    permit(user);
    if (route === "GET admin/coverage") return coverage();
    if (key === "imports") await throttle("import" + uid, 15);
    const result = await (
      await import("@/server/services/admin")
    ).admin(user, method, path.slice(1), body, q);
    if (extra === "publish" || extra === "archive" || extra === "rollback") {
      revalidatePath("/");
      revalidatePath("/sources");
      revalidatePath("/learn");
    }
    return result;
  }
  if (route === "GET me/dashboard") return stats(uid);
  if (route === "GET me/progress")
    return stats(
      uid,
      z.coerce.number().int().min(1).max(366).default(30).parse(q.days),
    );
  if (route === "GET me/settings") return user.settings;
  if (route === "PATCH me/settings") return preferences(uid, body);
  if (route === "GET me/export") return exportData(uid);
  if (route === "POST me/restore") return restorePersonal(uid, body);
  if (route === "DELETE me/account") return forget(uid, body);
  if (route === "POST me/events") return activity(uid, body);
  if (route === "GET me/saved-words")
    return (
      await db.savedWord.findMany({
        where: { userId: uid, sense: { reviewStatus: "PUBLISHED" } },
        select: { senseId: true },
      })
    ).map((w) => w.senseId);
  if (
    root === "me" &&
    key === "saved-words" &&
    op &&
    ["POST", "DELETE"].includes(method)
  )
    return save(uid, op, body, method === "DELETE");
  if (route === "POST me/notebooks") return notebook(uid, body);
  if (route === "GET me/notebooks") return books(uid);
  if (
    root === "me" &&
    key === "lessons" &&
    op &&
    extra === "progress" &&
    method === "PUT"
  ) {
    const item = await db.attempt.findFirst({
      where: {
        userId: uid,
        lesson: { lessonId: op },
        status: "OPEN",
        mode: "lesson",
      },
    });
    check(item, 404, "Không có lượt học đang mở.");
    return navigate(uid, item.id, body);
  }
  if (route === "GET reviews/due") return due(uid, q.book);
  if (
    root === "reviews" &&
    key &&
    method === "POST" &&
    ["rate", "undo"].includes(op)
  )
    return rate(uid, key, body, op === "undo");
  if (route === "POST attempts") return begin(uid, body);
  if (root === "attempts" && key) {
    if (!op && method === "GET") return attempt(uid, key);
    if (op === "answers" && method === "POST")
      return recordAnswer(uid, key, body);
    if (op === "submit" && method === "POST") return submit(uid, key, body);
    if (op === "progress" && method === "PUT") return navigate(uid, key, body);
  }
  throw new Problem(404, "Không tìm thấy địa chỉ này.");
}

async function handle(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const requestId = crypto.randomUUID();
  try {
    const { path } = await context.params;
    const data = await execute(req, path);
    return NextResponse.json({ data, meta: { requestId } }, { headers: noStore });
  } catch (err) {
    if (err instanceof Problem) {
      logger.warn({ requestId, status: err.status, err: err.message });
      return NextResponse.json(
        {
          error: {
            code: "PROBLEM",
            message: err.message,
            requestId,
            ...(err.state !== undefined ? { state: err.state } : {}),
          },
        },
        { status: err.status, headers: noStore },
      );
    }
    if (err instanceof z.ZodError) {
      const fieldErrors = Object.fromEntries(
        err.issues.map((i) => [i.path.join(".") || "input", i.message]),
      );
      logger.warn({ requestId, status: 400, code: "VALIDATION" });
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION",
            message: err.issues[0]?.message || "Dữ liệu đầu vào chưa hợp lệ.",
            requestId,
            fieldErrors,
          },
        },
        { status: 400, headers: noStore },
      );
    }
    const prismaCode =
      typeof err === "object" && err && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (prismaCode === "P2002") {
      return NextResponse.json(
        {
          error: {
            code: "CONFLICT",
            message: "Bản ghi đã tồn tại.",
            requestId,
          },
        },
        { status: 409, headers: noStore },
      );
    }
    logger.error({ requestId, status: 500, name: err instanceof Error ? err.name : "Error" });
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL",
          message: "Máy chủ gặp sự cố tạm thời.",
          requestId,
        },
      },
      { status: 500, headers: noStore },
    );
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const PUT = handle;
export const DELETE = handle;
