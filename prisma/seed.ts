import "dotenv/config";
import { readFileSync } from "node:fs";
import lessons from "../content/lessons.json";
import usage from "../content/usage.json";
import manifest from "../content/manifests/topik.json";
import { db, json, lock } from "../src/server/repositories/db";
import { digest } from "../src/server/services/security";
import { tracks } from "../src/lib/validation";
import { searchableRoman, vietnamese } from "../src/lib/normalization";
import { JAMO_LIST, extractUniqueJamo } from "../src/lib/korean/hangul";
import { analyzePronunciation } from "../src/lib/korean/phonology";
import { questions } from "./questions";
import { lessonBody } from "../src/features/lesson/model";

async function main() {
  const checksum = digest(readFileSync("content/lessons.json"));
  const levels: Record<string, string> = manifest.verifiedHeadwords;

  await db.$transaction(
    async (tx) => {
      await lock(tx, "seed");

      const source = await tx.contentSource.upsert({
        where: { checksum },
        create: {
          url: "/sources",
          license: "Kinetopik · nội dung tự biên soạn",
          revision: "2026.12.1",
          checksum,
          attribution:
            "Kinetopik · giáo trình tiếng Hàn tự biên soạn, đối chiếu NIKL KRDICT (CC BY-SA 2.0 KR) và khung TOPIK I–II",
          reviewer: "Đối chiếu kỹ thuật tự động · sẵn sàng thẩm định sư phạm",
        },
        update: {
          license: "Kinetopik · nội dung tự biên soạn",
          attribution:
            "Kinetopik · giáo trình tiếng Hàn tự biên soạn, đối chiếu NIKL KRDICT (CC BY-SA 2.0 KR) và khung TOPIK I–II",
        },
      });

      // Seed all 40 modern Hangul Jamo
      await tx.jamo.createMany({
        data: JAMO_LIST.map((j) => ({
          id: j.symbol,
          symbol: j.symbol,
          nameKo: j.nameKo,
          roman: j.roman,
          category: j.category,
          strokeCount: j.strokeCount,
          mnemonicVi: j.mnemonicVi,
          batchimSound: j.batchimSound,
        })),
        skipDuplicates: true,
      });

      for (const [pos, l] of lessons.entries()) {
        if (await tx.lesson.findUnique({ where: { slug: l.slug } })) continue;
        const level = l.track === "topik" ? l.level : "";
        const courseId = l.track + level;
        const courseTitle =
          l.track === "topik"
            ? `${Number(level) <= 2 ? "TOPIK I" : "TOPIK II"} · Cấp ${level}`
            : tracks[l.track as keyof typeof tracks];

        await tx.course.upsert({
          where: { id: courseId },
          update: {},
          create: {
            id: courseId,
            slug: courseId,
            title: courseTitle,
            track: l.track,
            standardVersion: level ? manifest.standardVersion : "Kinetopik 1",
            level,
            status: "PUBLISHED",
          },
        });

        const unitId = "u-" + l.slug;
        await tx.unit.create({
          data: {
            id: unitId,
            courseId,
            position: pos + 1,
            title: l.title,
            status: "PUBLISHED",
          },
        });

        await tx.lesson.create({
          data: {
            id: l.slug,
            slug: l.slug,
            title: l.title,
            unitId,
            position: 1,
          },
        });

        const ids: string[] = [];
        for (const [i, w] of l.words.entries()) {
          const jamos = extractUniqueJamo(w.hangul);
          const existingWord = await tx.word.findUnique({
            where: { hangul: w.hangul },
          });
          let wordId = existingWord?.id;
          if (!wordId) {
            const createdWord = await tx.word.create({
              data: {
                hangul: w.hangul,
                hanja: w.hanja || "",
                normalizedSearch: w.hangul + (w.hanja || ""),
                jamos: {
                  create: jamos.map((jamoId, position) => ({
                    jamoId,
                    position,
                  })),
                },
              },
            });
            wordId = createdWord.id;
          }

          const existingSense = await tx.wordSense.findUnique({
            where: {
              wordId_pronunciation_meaningVi: {
                wordId,
                pronunciation: w.pronunciation,
                meaningVi: w.meaningVi,
              },
            },
          });

          if (existingSense) {
            ids[i] = existingSense.id;
          } else {
            const matchingExamples = l.examples.filter((e) =>
              e.text.includes(w.hangul.replace(/다$/, "")),
            );
            const fallbackExample = matchingExamples.length
              ? matchingExamples
              : [l.examples[i % l.examples.length]];

            const record = await tx.wordSense.create({
              data: {
                wordId,
                pronunciation: w.pronunciation,
                romanization: w.romanization,
                normalizedRoman: searchableRoman(w.romanization),
                sinoVi: w.sinoVi || null,
                meaningVi: w.meaningVi,
                normalizedVi: vietnamese(w.meaningVi),
                pos: w.pos,
                tag: l.track,
                level: levels[w.hangul] ?? (level || null),
                irregular: w.irregular || null,
                politeness: w.politeness || null,
                usageNote: w.usageNote || null,
                sourceId: source.id,
                reviewStatus: "PUBLISHED",
                examples: {
                  create: fallbackExample.map((ex) => ({
                    text: ex.text,
                    pronunciation: ex.pronunciation,
                    romanization: ex.romanization,
                    translationVi: ex.translationVi,
                  })),
                },
              },
            });
            ids[i] = record.id;
          }
        }

        const version = await tx.lessonVersion.create({
          data: {
            lessonId: l.slug,
            title: l.title,
            objectives: l.objective,
            version: 1,
            sourceId: source.id,
            publishedAt: new Date(),
            words: {
              create: ids.map((senseId, position) => ({ senseId, position })),
            },
            steps: {
              create: [
                {
                  kind: "grammar-dialogue",
                  position: 0,
                  payloadJson: json(lessonBody.parse(l)),
                },
                ...ids.map((senseId, i) => ({
                  kind: "word",
                  position: i + 1,
                  payloadJson: { senseId },
                })),
              ],
            },
            exercises: { create: questions(l, ids) },
          },
        });

        await tx.lesson.update({
          where: { id: l.slug },
          data: { status: "PUBLISHED", currentVersionId: version.id },
        });
      }

      // Additive supplemental usage examples
      const vocabulary = await tx.wordSense.findMany({
        where: { reviewStatus: "PUBLISHED" },
        select: { id: true, word: { select: { hangul: true } } },
      });
      const byTerm = new Map(vocabulary.map((s) => [s.word.hangul, s.id]));
      const supplemental = usage.flatMap(({ terms, ...phrase }) =>
        terms.flatMap((term) => {
          const senseId = byTerm.get(term);
          return senseId ? [{ ...phrase, senseId }] : [];
        }),
      );
      if (supplemental.length) {
        await tx.example.createMany({ data: supplemental, skipDuplicates: true });
      }

      // Seed 3 Published Exams: Placement, TOPIK I Mock, EPS-TOPIK / Workplace Mock
      const examSpecs: [string, string, string, string[], number[], number][] = [
        [
          "placement",
          "Đánh giá đầu vào tiếng Hàn",
          "Nền tảng → TOPIK II",
          ["hangul-batchim", "topik-1-chao-hoi", "topik-2-mua-sam"],
          [0, 2, 3, 11],
          900,
        ],
        [
          "topik-1-mock",
          "Thi thử TOPIK I (Cấp 1–2)",
          "TOPIK I",
          [
            "topik-1-chao-hoi",
            "topik-1-thoi-gian",
            "topik-2-mua-sam",
            "topik-2-giao-thong",
          ],
          [0, 1, 2, 3, 11],
          1500,
        ],
        [
          "eps-work-mock",
          "Thi thử EPS-TOPIK · Nhà máy & Công sở",
          "EPS & Công sở",
          [
            "van-phong-cong-so",
            "nha-may-ca-lam",
            "nha-may-an-toan",
            "nha-may-chat-luong",
          ],
          [0, 2, 3, 9, 11],
          1500,
        ],
      ];

      for (const [examId, title, level, slugs, positions, durationSeconds] of examSpecs) {
        if (await tx.exam.findUnique({ where: { id: examId } })) continue;
        const exRows = await tx.exercise.findMany({
          where: {
            position: { in: positions },
            lesson: { activeFor: { slug: { in: slugs } } },
          },
          orderBy: [{ lessonVersionId: "asc" }, { position: "asc" }],
        });
        if (!exRows.length) continue;
        await tx.exam.create({
          data: {
            id: examId,
            title,
            standardVersion: manifest.standardVersion,
            level,
            durationSeconds,
            status: "PUBLISHED",
            items: {
              create: exRows.map((e, position) => ({
                exerciseId: e.id,
                position,
              })),
            },
          },
        });
      }
      // Keep pronunciation/romanization synchronized when phonology rules improve
      const allSenses = await tx.wordSense.findMany({
        select: { id: true, romanization: true, word: { select: { hangul: true } } },
      });
      for (const s of allSenses) {
        const nextRom = analyzePronunciation(s.word.hangul).romanization;
        if (nextRom && nextRom !== s.romanization) {
          await tx.wordSense.update({
            where: { id: s.id },
            data: { romanization: nextRom, normalizedRoman: searchableRoman(nextRom) },
          });
        }
      }
      const allExamples = await tx.example.findMany({
        select: { id: true, text: true, romanization: true },
      });
      for (const ex of allExamples) {
        const nextRom = analyzePronunciation(ex.text).romanization;
        if (nextRom && nextRom !== ex.romanization) {
          await tx.example.update({
            where: { id: ex.id },
            data: { romanization: nextRom },
          });
        }
      }
    },
    { timeout: 60000 },
  );

  console.log("Seed Kinetopik hoàn tất thành công!");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
