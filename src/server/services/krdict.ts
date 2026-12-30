import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import source from "../../../content/krdict/manifest.json";
import topikManifest from "../../../content/manifests/topik.json";
import { nfc, searchableRoman, vietnamese } from "@/lib/normalization";
import { hasHangul } from "@/lib/korean/hangul";
import { analyzePronunciation, type PhonologyRuleHit } from "@/lib/korean/phonology";
import { conjugateKorean, deinflectKorean, type ConjugationTable } from "@/lib/korean/conjugation";

type Row = [
  hangul: string,
  hanja: string,
  pronounced: string,
  romanization: string,
  pos: string,
  band: string,
  meaningVi: string,
  defHint: string,
  latin: string,
  viIndex: string,
];

export type ReferenceWord = {
  hangul: string;
  hanja: string;
  pronounced: string;
  romanization: string;
  pos: string;
  band: string;
  meaningVi: string;
  defHint: string;
};

export type ReferencePage = {
  source: typeof source;
  items: ReferenceWord[];
  page: number;
  pages: number;
  total: number;
  exact: boolean;
  unavailable?: boolean;
};

export type ReaderToken =
  | { kind: "plain"; text: string }
  | {
      kind: "word";
      text: string;
      lemma: string;
      suffix: string;
      hanja: string;
      pronounced: string;
      romanization: string;
      pos: string;
      band: string;
      topikLevel: string | null;
      meaningVi: string;
      defHint: string;
      rules: PhonologyRuleHit[];
      conjugation: ConjugationTable | null;
      alternates: { pos: string; meaningVi: string; hanja: string }[];
    };

export type ReaderAnalysis = {
  source: typeof source;
  tokens: ReaderToken[];
  stats: {
    totalWords: number;
    uniqueWords: number;
    beginner: number;
    intermediate: number;
    advanced: number;
    other: number;
    soundChanges: number;
  };
  unavailable?: boolean;
};

let index: Promise<Row[]> | undefined;
let lookupMap: Promise<Map<string, ReferenceWord[]>> | undefined;
const pageSize = 10;
const topikLevels = topikManifest.verifiedHeadwords as Record<string, string>;

async function readIndex(): Promise<Row[]> {
  const bytes = await readFile(
    join(process.cwd(), "content/krdict/entries.tsv.gz"),
  );
  if (createHash("sha256").update(bytes).digest("hex") !== source.sha256) {
    throw new Error("Sai mã băm KRDICT");
  }
  const text = (await promisify(gunzip)(bytes)).toString("utf8");
  const rows = text.split("\n").map((line) => line.split("\t") as Row);
  if (rows.length !== source.entries || rows.some((row) => row.length !== 10)) {
    throw new Error("Sai định dạng KRDICT");
  }
  return rows;
}

async function getRows() {
  index ??= readIndex().catch((error) => {
    index = undefined;
    throw error;
  });
  return index;
}

async function getLookupMap() {
  lookupMap ??= getRows()
    .then((rows) => {
      const map = new Map<string, ReferenceWord[]>();
      for (const row of rows) {
        const entry: ReferenceWord = {
          hangul: row[0],
          hanja: row[1],
          pronounced: row[2],
          romanization: row[3],
          pos: row[4],
          band: row[5],
          meaningVi: row[6],
          defHint: row[7],
        };
        const list = map.get(row[0]);
        if (!list) map.set(row[0], [entry]);
        else if (list.length < 4) list.push(entry);
      }
      return map;
    })
    .catch((error) => {
      lookupMap = undefined;
      throw error;
    });
  return lookupMap;
}

// Smart Korean Reader: splits eojeols, applies morphological de-inflection (particles & verb endings),
// matches 54k+ KRDICT entries, attaches automatic phonological rules [발음], and verb conjugation tables!
export async function analyzeKoreanText(
  rawText: string,
): Promise<ReaderAnalysis> {
  const text = rawText.normalize("NFC").slice(0, 1200);
  const emptyStats = {
    totalWords: 0,
    uniqueWords: 0,
    beginner: 0,
    intermediate: 0,
    advanced: 0,
    other: 0,
    soundChanges: 0,
  };
  if (!text.trim()) return { source, tokens: [], stats: emptyStats };

  let dict: Map<string, ReferenceWord[]>;
  try {
    dict = await getLookupMap();
  } catch {
    console.error("Không thể nạp chỉ mục KRDICT cho Phòng đọc");
    return { source, tokens: [], stats: emptyStats, unavailable: true };
  }

  const tokens: ReaderToken[] = [];
  const unique = new Set<string>();
  const stats = { ...emptyStats };
  // Split preserving Hangul eojeol tokens vs spaces/punctuation/numbers
  const parts = text.split(/([\uAC00-\uD7A3]+)/u);

  for (const part of parts) {
    if (!part) continue;
    if (!/^[\uAC00-\uD7A3]+$/u.test(part)) {
      tokens.push({ kind: "plain", text: part });
      continue;
    }

    const candidates = deinflectKorean(part);
    let matched: { lemma: string; suffix: string; entries: ReferenceWord[] } | null = null;
    for (const c of candidates) {
      const hit = dict.get(c.candidate);
      if (hit && hit.length > 0) {
        matched = { lemma: c.candidate, suffix: c.suffix, entries: hit };
        break;
      }
    }

    const analysis = analyzePronunciation(part);
    const primary = matched?.entries[0];
    const lemma = matched?.lemma ?? part;
    const isVerbOrAdj =
      primary?.pos.includes("Động từ") ||
      primary?.pos.includes("Tính từ") ||
      lemma.endsWith("다");

    tokens.push({
      kind: "word",
      text: part,
      lemma,
      suffix: matched?.suffix ?? "",
      hanja: primary?.hanja ?? "",
      pronounced: analysis.pronounced,
      romanization: analysis.romanization,
      pos: primary?.pos ?? "",
      band: primary?.band ?? "",
      topikLevel: topikLevels[lemma] ?? topikLevels[part] ?? null,
      meaningVi: primary?.meaningVi ?? "Chưa có mục từ trực tiếp trong KRDICT.",
      defHint: primary?.defHint ?? "",
      rules: analysis.rules,
      conjugation: isVerbOrAdj && lemma.endsWith("다") ? conjugateKorean(lemma) : null,
      alternates: (matched?.entries.slice(1, 3) ?? []).map((e) => ({
        pos: e.pos,
        meaningVi: e.meaningVi,
        hanja: e.hanja,
      })),
    });

    stats.totalWords++;
    if (analysis.changed) stats.soundChanges++;
    if (!unique.has(lemma)) {
      unique.add(lemma);
      if (primary?.band === "Sơ cấp") stats.beginner++;
      else if (primary?.band === "Trung cấp") stats.intermediate++;
      else if (primary?.band === "Cao cấp") stats.advanced++;
      else stats.other++;
    }
  }

  stats.uniqueWords = unique.size;
  return { source, tokens, stats };
}

export async function lookupReference(
  query: string,
  requestedPage: number,
  local: { word: { hangul: string }; meaningVi: string }[],
): Promise<ReferencePage> {
  const raw = nfc(query);
  const compact = raw.replace(/\s+/g, "");
  const rom = searchableRoman(raw);
  const vi = vietnamese(raw);
  const empty = {
    source,
    items: [],
    total: 0,
    pages: 0,
    page: 1,
    exact: false,
  };
  if (!compact || compact.includes("|") || !/[\p{L}\p{N}]/u.test(compact)) {
    return empty;
  }

  let rows: Row[];
  try {
    rows = await getRows();
  } catch {
    console.error("Không thể nạp chỉ mục KRDICT");
    return { ...empty, unavailable: true };
  }

  const shown = new Set(local.map((s) => s.word.hangul));
  const byHangul = hasHangul(compact);
  const wholeVi = "|" + vi + "|";
  const startVi = "|" + vi;
  const groups: Row[][] = [[], [], [], [], [], [], []];
  let directMatch = false;

  for (const row of rows) {
    const [hangul, hanja, , , , , meaningVi, , latin, viIdx] = row;
    let rank: number;
    if (hangul === compact || (hanja && hanja === compact)) {
      rank = 0;
    } else if (byHangul) {
      if (hangul.startsWith(compact)) rank = 2;
      else if (hangul.includes(compact)) rank = 4;
      else continue;
    } else if (rom && latin === rom) {
      rank = 0;
    } else {
      const at = vi ? viIdx.indexOf(vi) : -1;
      if (at === 1 && viIdx.startsWith(wholeVi) && vietnamese(meaningVi).startsWith(vi)) {
        rank = 1;
      } else if (at >= 0 && viIdx.includes(wholeVi)) {
        rank = 2;
      } else if (at === 1 && vi.length >= 2 && viIdx.startsWith(startVi)) {
        rank = 3;
      } else if (rom.length >= 2 && latin.startsWith(rom)) {
        rank = 4;
      } else if (at >= 0 && vi.length >= 3) {
        rank = 5;
      } else if (rom.length >= 3 && latin.includes(rom)) {
        rank = 6;
      } else {
        continue;
      }
    }
    if (rank <= 2) directMatch = true;
    if (shown.has(hangul)) continue;
    groups[rank].push(row);
  }

  if (directMatch && !byHangul) groups.length = 5;
  const total = groups.reduce((count, g) => count + g.length, 0);
  const pages = Math.ceil(total / pageSize);
  const page = Math.min(requestedPage, pages || 1);
  const items: ReferenceWord[] = [];
  let offset = (page - 1) * pageSize;

  for (const group of groups) {
    if (offset >= group.length) {
      offset -= group.length;
      continue;
    }
    for (const row of group.slice(offset, offset + pageSize - items.length)) {
      items.push({
        hangul: row[0],
        hanja: row[1],
        pronounced: row[2],
        romanization: row[3],
        pos: row[4],
        band: row[5],
        meaningVi: row[6],
        defHint: row[7],
      });
    }
    offset = 0;
    if (items.length === pageSize) break;
  }

  return {
    source,
    items,
    total,
    pages,
    page,
    exact: groups.slice(0, 3).some((g) => g.length > 0),
  };
}
