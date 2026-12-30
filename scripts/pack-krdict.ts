import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { analyzePronunciation } from "../src/lib/korean/phonology";
import { searchableRoman, vietnamese } from "../src/lib/normalization";

const SOURCE_URL =
  "https://github.com/Lyroxide/yomitan-ko-dic/releases/download/2.0.0/KO-VI.KRDICT.-.no.examples.261203.zip";
const EXPECTED_ZIP_SHA256 =
  "bd7fa217df82bd076db1de721e3081c05c24908b162cc9c38de54bb49fce1a19";

const digest = (data: Buffer | string) =>
  createHash("sha256").update(data).digest("hex");

type StructuredNode =
  | string
  | StructuredNode[]
  | {
      tag?: string;
      data?: Record<string, string>;
      lang?: string;
      content?: StructuredNode;
    };

function extractText(node: StructuredNode | undefined): string {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  return extractText(node.content);
}

function collectClass(
  node: StructuredNode | undefined,
  cls: string,
  out: string[],
) {
  if (!node || typeof node === "string") return;
  if (Array.isArray(node)) {
    for (const item of node) collectClass(item, cls, out);
    return;
  }
  if (node.data?.class === cls) {
    const txt = extractText(node.content).replace(/\s+/g, " ").trim();
    if (txt) out.push(txt);
    return;
  }
  if (node.content) collectClass(node.content, cls, out);
}

function starToBand(star: string): string {
  if (star.includes("★★★")) return "Sơ cấp";
  if (star.includes("★★")) return "Trung cấp";
  if (star.includes("★")) return "Cao cấp";
  return "";
}

function starRank(star: string): number {
  if (star.includes("★★★")) return 0;
  if (star.includes("★★")) return 1;
  if (star.includes("★")) return 2;
  return 3;
}

async function pack() {
  const zipPath = process.argv[2] || join(process.cwd(), "tmp/krdict-ko-vi.zip");
  const zipBytes = await readFile(zipPath);
  const actualSha = digest(zipBytes);
  if (actualSha !== EXPECTED_ZIP_SHA256) {
    throw new Error(
      `Sai mã SHA-256 KRDICT: kỳ vọng ${EXPECTED_ZIP_SHA256}, thực tế ${actualSha}`,
    );
  }

  // Extract term_bank_*.json cleanly using Python's stdlib zipfile to avoid extra npm deps
  const pyOut = execFileSync(
    "python",
    [
      "-c",
      `import zipfile, json, sys
z = zipfile.ZipFile(sys.argv[1])
banks = sorted([n for n in z.namelist() if n.startswith("term_bank_") and n.endswith(".json")])
out = []
for b in banks:
    data = json.loads(z.read(b).decode("utf-8"))
    for row in data:
        term = row[0]
        # Skip Hanja-only lookup aliases (they have reading in row[1])
        if row[1]:
            continue
        out.append(row)
sys.stdout.buffer.write(json.dumps(out, ensure_ascii=False).encode("utf-8"))`,
      zipPath,
    ],
    { maxBuffer: 256 * 1024 * 1024 },
  );

  const rawRows = JSON.parse(pyOut.toString("utf8")) as [
    string,
    string,
    string,
    string,
    number,
    { type: string; content: StructuredNode }[],
    number,
    string,
  ][];

  const headwords = new Set<string>();
  const records: {
    line: string;
    head: string;
    rank: number;
    score: number;
  }[] = [];

  for (const row of rawRows) {
    const term = row[0].normalize("NFC").trim();
    if (!term || !/[\uAC00-\uD7A3]/.test(term)) continue;
    const pos = (row[2] || "").replace(/\u00a0/g, " ").trim();
    const score = Number(row[4] || 0);
    const stars = row[7] || "";
    const content = row[5]?.[0]?.content;

    const origins: string[] = [];
    const lemmas: string[] = [];
    const defs: string[] = [];
    collectClass(content, "origin", origins);
    collectClass(content, "lemma", lemmas);
    collectClass(content, "def", defs);

    const hanja = origins[0]?.replace(/[^一-龥]/g, "") || "";
    const glossParts = lemmas.length ? lemmas : defs.slice(0, 2);
    const meaningVi = glossParts
      .map((g) => g.replace(/[\t\r\n]+/g, " ").trim())
      .filter(Boolean)
      .slice(0, 4)
      .join(" · ");
    if (!meaningVi) continue;

    const defHint = defs[0]
      ? defs[0].replace(/[\t\r\n]+/g, " ").trim().slice(0, 140)
      : "";

    const analysis = analyzePronunciation(term);
    const band = starToBand(stars);
    const viTokens = glossParts
      .flatMap((g) => g.split(/[,;/]/))
      .map(vietnamese)
      .filter(Boolean);

    headwords.add(term);

    // 9 tab-separated columns:
    // 0:hangul 1:hanja 2:pronounced 3:romanization 4:pos 5:band 6:meaningVi 7:defHint 8:latin 9:viIndex
    const line = [
      term,
      hanja,
      analysis.pronounced,
      analysis.romanization,
      pos,
      band,
      meaningVi,
      defHint,
      searchableRoman(analysis.romanization),
      "|" + [...new Set(viTokens)].join("|") + "|",
    ]
      .map((col) => col.replace(/[\t\r\n]/g, " "))
      .join("\t");

    records.push({
      line,
      head: term,
      rank: starRank(stars),
      score,
    });
  }

  records.sort(
    (a, b) =>
      a.rank - b.rank ||
      b.score - a.score ||
      a.head.length - b.head.length,
  );

  const payload = Buffer.from(records.map((r) => r.line).join("\n"), "utf8");
  const compressed = gzipSync(payload, { level: 9 });
  const outSha = digest(compressed);

  const manifest = {
    name: "KRDICT Hàn–Việt (한국어기초사전)",
    author: "Viện Ngôn ngữ Quốc gia Hàn Quốc (국립국어원 · NIKL) · Đóng gói bởi Lyroxide",
    version: "2026-10-19 (yomitan-ko-dic 2.0.0)",
    revision: "krdict_ko-vi_261203_no-examples",
    source: SOURCE_URL,
    sourceSha256: EXPECTED_ZIP_SHA256,
    license: "CC BY-SA 2.0 KR",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/kr/",
    origin: "https://krdict.korean.go.kr/vie/mainAction",
    changes:
      "Trích xuất mục từ Hangul, gốc Hanja, từ loại, bậc NIKL (Sơ/Trung/Cao cấp), nghĩa tiếng Việt, bổ sung phân tích biến âm chuẩn [발음] và chỉ mục tìm kiếm.",
    entries: records.length,
    headwords: headwords.size,
    sha256: outSha,
  };

  await mkdir("content/krdict", { recursive: true });
  await writeFile("content/krdict/entries.tsv.gz", compressed);
  await writeFile(
    "content/krdict/manifest.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  console.log(
    `Đã đóng gói KRDICT Hàn–Việt: ${manifest.entries} nghĩa, ${manifest.headwords} mục từ, ${(compressed.length / 1024 / 1024).toFixed(2)} MB, SHA-256 ${manifest.sha256}`,
  );
}

void pack();
