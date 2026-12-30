import { z } from "zod";
import { id } from "@/lib/validation";
import { check, Problem, throttle } from "./security";
import { lesson } from "./catalog";

export function tutorEnabled() {
  return (
    process.env.INETOPIK_AI === "local" &&
    Boolean(process.env.INETOPIK_AI_MODEL?.trim())
  );
}

const inputSchema = z
  .object({
    slug: id,
    index: z.int().min(0).max(10),
  })
  .strict();

export async function tutor(userId: string, body: unknown) {
  check(tutorEnabled(), 503, "Trợ giảng cục bộ hiện đang tắt.");
  await throttle("tutor:" + userId, 4);
  const { slug, index } = inputSchema.parse(body);
  const item = await lesson(slug);
  check(item, 404, "Không tìm thấy bài học.");
  const phrase = item.body.examples[index];
  check(phrase, 400, "Không tìm thấy câu ví dụ.");

  const model = process.env.INETOPIK_AI_MODEL!.trim();
  const prompt = [
    "Bạn là trợ giảng tiếng Hàn cho người Việt. Hãy giải thích ngắn gọn (tối đa 5 dòng) cấu trúc ngữ pháp, biến âm và mức độ kính ngữ của câu sau bằng tiếng Việt:",
    `Câu tiếng Hàn: ${phrase.text}`,
    `Phát âm chuẩn: [${phrase.pronunciation}] (${phrase.romanization})`,
    `Nghĩa tiếng Việt: ${phrase.translationVi}`,
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt, stream: false }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Problem(503, "Mô hình cục bộ không phản hồi.");
    const data = (await res.json()) as { response?: string };
    return {
      ai: true,
      model,
      text: (data.response || "").trim().slice(0, 1200),
    };
  } catch (err) {
    if (err instanceof Problem) throw err;
    throw new Problem(503, "Không kết nối được Ollama tại 127.0.0.1:11434.");
  } finally {
    clearTimeout(timer);
  }
}
