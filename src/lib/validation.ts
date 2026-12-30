import { z } from "zod";

export const id = z.string().trim().min(1).max(128);

export const email = z
  .email("Nhập địa chỉ email hợp lệ.")
  .max(254)
  .toLowerCase();

export const login = z.object({
  email,
  password: z
    .string()
    .min(10, "Dùng ít nhất 10 ký tự.")
    .max(128, "Tối đa 128 ký tự."),
});

export const signup = login.extend({
  name: z.string().trim().min(1, "Nhập tên của bạn.").max(64),
});

export const recovery = login.extend({
  code: z.string().trim().min(20).max(120),
});

export const tracks = {
  hangul: "Hangul & Biến âm",
  topik: "TOPIK",
  daily: "Đời sống",
  office: "Văn phòng",
  factory: "Nhà máy · EPS",
};

export const goals = ["Giao tiếp", "Thi TOPIK", "Đi làm", "Nhà máy · EPS"] as const;
export type Goal = (typeof goals)[number];

export const goalTracks = {
  "Giao tiếp": "daily",
  "Thi TOPIK": "topik",
  "Đi làm": "office",
  "Nhà máy · EPS": "factory",
} as const satisfies Record<Goal, keyof typeof tracks>;

export const settings = z
  .strictObject({
    dailyGoalMinutes: z.union([
      z.literal(10),
      z.literal(15),
      z.literal(30),
      z.literal(45),
    ]),
    timezone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat("vi", { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }),
    audioRate: z.number().min(0.7).max(1.2),
    voice: z.string().max(180),
    fontSize: z.int().min(36).max(84),
    theme: z.enum(["light", "system", "dark"]),
    showRomanization: z.boolean(),
    showPhonetics: z.boolean(),
    showSinoVi: z.boolean(),
    knownHangul: z.boolean(),
    track: z.enum(["daily", "hangul", "topik", "office", "factory"]),
    goal: z.string().trim().min(1).max(60),
    goals: z
      .array(z.enum(goals))
      .min(1)
      .max(goals.length)
      .refine((values) => new Set(values).size === values.length),
    newLimit: z.int().min(5).max(20),
    onboarding: z.int().min(0).max(4),
  })
  .partial()
  .transform((data) => {
    if (data.goals) return { ...data, goal: data.goals[0] };
    if (data.goal) {
      const match = goals.find((g) => g === data.goal);
      return { ...data, goals: [match ?? goals[0]] };
    }
    return data;
  });

export function safeReturn(raw?: string) {
  if (!raw || !/^\/(?![/\\])[\w\-\uAC00-\uD7A3\u3131-\u3163%/?&=.]*$/u.test(raw))
    return "/dashboard";
  return raw;
}

export const eventInput = z.object({
  type: z.enum([
    "write",
    "speak",
    "translate",
    "dialogue",
    "conjugate",
    "report",
    "replay",
    "hard",
  ]),
  subject: id,
  detail: z.string().max(800),
  requestId: z.uuid(),
});

export const request = z.object({ requestId: z.uuid() });
export const roles = z.enum(["LEARNER", "EDITOR", "REVIEWER", "ADMIN"]);
export const direction = z.enum(["READ", "RECALL", "LISTEN"]);
export const ALLOWED_LICENSES = [
  "CC0-1.0",
  "CC-BY-4.0",
  "CC-BY-SA-2.0-KR",
  "Kinetopik · nội dung tự sở hữu",
] as const;
