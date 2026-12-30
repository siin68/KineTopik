import { mkdirSync, writeFileSync } from "node:fs";
import { LESSONS_PART_1 } from "./curriculum/part1";
import { LESSONS_PART_2, ACADEMIC_PASSAGES } from "./curriculum/part2";
import { analyzePronunciation } from "../src/lib/korean/phonology";
import { detectIrregular } from "../src/lib/korean/conjugation";

const allRaw = [...LESSONS_PART_1, ...LESSONS_PART_2];

const lessons = allRaw.map((l) => ({
  ...l,
  words: l.words.map((w) => {
    const p = analyzePronunciation(w.hangul);
    const isVerbOrAdj = w.pos === "Động từ" || w.pos === "Tính từ";
    return {
      hangul: w.hangul,
      hanja: w.hanja ?? "",
      sinoVi: w.sinoVi ?? "",
      pronunciation: p.pronounced,
      romanization: p.romanization,
      meaningVi: w.meaningVi,
      pos: w.pos,
      irregular: w.irregular ?? (isVerbOrAdj ? detectIrregular(w.hangul) : ""),
      politeness: w.politeness ?? "",
      usageNote: w.usageNote ?? "",
    };
  }),
  examples: l.examples.map((ex) => {
    const p = analyzePronunciation(ex.text);
    return {
      text: ex.text,
      pronunciation: p.pronounced,
      romanization: p.romanization,
      translationVi: ex.translationVi,
    };
  }),
}));

// Generate 3 situational speaking prompts per lesson (72 scenarios total)
const speaking = lessons.flatMap((l) => [
  {
    slug: l.slug,
    group: 0,
    situationVi: `Áp dụng từ nhóm đầu bài “${l.title}” để tự giới thiệu hoặc mô tả tình huống của chính bạn.`,
    frameKo: `${l.words[0].hangul} … ${l.words[1]?.hangul ?? ""}`,
    framePron: analyzePronunciation(`${l.words[0].hangul} ${l.words[1]?.hangul ?? ""}`).pronounced,
    frameRoman: analyzePronunciation(`${l.words[0].hangul} ${l.words[1]?.hangul ?? ""}`).romanization,
    hintVi: `Thử đặt một câu hoàn chỉnh chứa “${l.words[0].hangul}” (${l.words[0].meaningVi}) và chia đúng đuôi lịch sự.`,
    terms: l.words.slice(0, 3).map((w) => w.hangul),
  },
  {
    slug: l.slug,
    group: 1,
    situationVi: `Đặt câu hỏi lịch sự cho đồng nghiệp hoặc bạn Hàn Quốc liên quan đến chủ đề “${l.title}”.`,
    frameKo: `${l.words[3]?.hangul ?? l.words[0].hangul} …?`,
    framePron: analyzePronunciation(l.words[3]?.hangul ?? l.words[0].hangul).pronounced,
    frameRoman: analyzePronunciation(l.words[3]?.hangul ?? l.words[0].hangul).romanization,
    hintVi: `Dùng “${l.words[3]?.hangul ?? l.words[0].hangul}” (${l.words[3]?.meaningVi ?? l.words[0].meaningVi}) kết thúc bằng -아요/어요? hoặc -습니까?.`,
    terms: l.words.slice(3, 6).map((w) => w.hangul),
  },
  {
    slug: l.slug,
    group: 2,
    situationVi: `Phản hồi tự nhiên trong bối cảnh thực tế theo mẫu bài “${l.title}”.`,
    frameKo: `네, ${l.words[6]?.hangul ?? l.words[0].hangul} …`,
    framePron: analyzePronunciation(`네, ${l.words[6]?.hangul ?? l.words[0].hangul}`).pronounced,
    frameRoman: analyzePronunciation(`네, ${l.words[6]?.hangul ?? l.words[0].hangul}`).romanization,
    hintVi: `Bắt đầu bằng 네/아니요 rồi nối ý dùng “${l.words[6]?.hangul ?? l.words[0].hangul}” (${l.words[6]?.meaningVi ?? l.words[0].meaningVi}).`,
    terms: l.words.slice(6).map((w) => w.hangul),
  },
]);

// Build academic passages enriched with phonetic readings
const academic = Object.fromEntries(
  Object.entries(ACADEMIC_PASSAGES).map(([slug, item]) => {
    const p = analyzePronunciation(item.text);
    return [
      slug,
      {
        ...item,
        pronunciation: p.pronounced,
        romanization: p.romanization,
      },
    ];
  }),
);

// Build TOPIK level manifest mapping headwords -> verified curriculum level
const verifiedHeadwords: Record<string, string> = {};
for (const l of lessons) {
  if (l.track === "topik" && l.level) {
    for (const w of l.words) {
      if (!verifiedHeadwords[w.hangul]) verifiedHeadwords[w.hangul] = l.level;
    }
  }
}

// Supplemental usage sentences covering words not directly substring-matched in lesson dialogue examples
const usageRaw: { text: string; translationVi: string; terms: string[] }[] = [
  { text: "한국어 발음 규칙을 알면 듣기가 쉬워져요.", translationVi: "Biết quy tắc biến âm tiếng Hàn thì việc nghe sẽ dễ hơn.", terms: ["한국어"] },
  { text: "선생님께서 학생들에게 숙제를 내주셨어요.", translationVi: "Thầy giáo đã giao bài tập cho các học sinh.", terms: ["선생님", "학생"] },
  { text: "오늘 저녁에 친구와 식당에서 만나요.", translationVi: "Tối nay tôi gặp bạn ở quán ăn.", terms: ["오늘", "저녁", "만나다", "식당"] },
  { text: "어제는 시간이 없어서 운동을 못 했어요.", translationVi: "Hôm qua không có thời gian nên tôi không tập thể dục được.", terms: ["어제", "시간", "운동하다"] },
  { text: "현금보다 카드로 계산하는 사람이 많아요.", translationVi: "Người thanh toán bằng thẻ nhiều hơn tiền mặt.", terms: ["카드", "계산하다"] },
  { text: "이 가게는 물건이 싸고 품질이 좋아요.", translationVi: "Cửa hàng này đồ rẻ mà chất lượng tốt.", terms: ["싸다", "품질", "좋다"] },
  { text: "다음 역에서 이호선으로 갈아타세요.", translationVi: "Ở ga tiếp theo bạn hãy chuyển sang tuyến số 2 nhé.", terms: ["역", "갈아타다"] },
  { text: "왼쪽 길로 가면 공원이 바로 나와요.", translationVi: "Đi đường bên trái sẽ thấy công viên ngay.", terms: ["왼쪽", "길"] },
  { text: "비행기가 인천 공항에 정시에 도착했어요.", translationVi: "Máy bay đã hạ cánh đúng giờ tại sân bay Incheon.", terms: ["공항", "도착하다"] },
  { text: "이번 주말 계획을 아직 못 세웠어요.", translationVi: "Tôi vẫn chưa lập kế hoạch cho cuối tuần này.", terms: ["계획"] },
  { text: "병원에 다녀온 뒤에 약을 잘 챙겨 먹었어요.", translationVi: "Sau khi đi bệnh viện về tôi đã uống thuốc đầy đủ.", terms: ["병원"] },
  { text: "몸이 아플 때는 무리하지 말고 쉬세요.", translationVi: "Lúc cơ thể đau ốm đừng cố quá sức mà hãy nghỉ ngơi.", terms: ["아프다", "쉬다"] },
  { text: "전통 문화와 현대 문화가 잘 어울려요.", translationVi: "Văn hóa truyền thống và văn hóa hiện đại hòa quyện rất đẹp.", terms: ["전통", "문화", "어울리다"] },
  { text: "두 표현의 미세한 차이를 구분해야 해요.", translationVi: "Cần phân biệt sự khác biệt tinh tế giữa hai cách diễn đạt.", terms: ["차이"] },
  { text: "뉴스에서 경제 전망을 자세히 보도했어요.", translationVi: "Bản tin đã tường thuật chi tiết triển vọng kinh tế.", terms: ["경제", "전망", "보도하다"] },
  { text: "환경 오염을 막기 위해 일회용품을 줄여요.", translationVi: "Tôi giảm dùng đồ một lần để ngăn ngừa ô nhiễm môi trường.", terms: ["환경", "오염"] },
  { text: "형과 누나가 주말에 우리 집에 놀러 와요.", translationVi: "Anh trai và chị gái cuối tuần sẽ sang nhà chúng tôi chơi.", terms: ["형", "누나", "우리", "집"] },
  { text: "오빠와 언니가 맛있는 음식을 준비했어요.", translationVi: "Anh trai và chị gái đã chuẩn bị món ăn ngon.", terms: ["오빠", "언니", "맛있다", "준비하다"] },
  { text: "여름에는 에어컨을 켜고 창문을 닫아요.", translationVi: "Mùa hè bật điều hòa thì đóng cửa sổ lại.", terms: ["에어컨"] },
  { text: "계약서 내용을 꼼꼼히 읽고 서명했어요.", translationVi: "Tôi đã đọc kỹ nội dung hợp đồng rồi ký tên.", terms: ["계약서", "계약"] },
  { text: "공장 안전 수칙을 지키면 사고를 예방할 수 있어요.", translationVi: "Tuân thủ quy tắc an toàn nhà máy có thể phòng ngừa tai nạn.", terms: ["공장", "안전"] },
  { text: "기계가 고장 나면 무리하게 작동하지 마세요.", translationVi: "Nếu máy hỏng thì đừng cố vận hành.", terms: ["기계", "고장", "작동하다"] },
];

const usage = usageRaw.map((u) => {
  const p = analyzePronunciation(u.text);
  return {
    text: u.text,
    pronunciation: p.pronounced,
    romanization: p.romanization,
    translationVi: u.translationVi,
    terms: u.terms,
  };
});

mkdirSync("content/manifests", { recursive: true });
writeFileSync("content/lessons.json", JSON.stringify(lessons, null, 2) + "\n", "utf8");
writeFileSync("content/speaking.json", JSON.stringify(speaking, null, 2) + "\n", "utf8");
writeFileSync("content/academic.json", JSON.stringify(academic, null, 2) + "\n", "utf8");
writeFileSync("content/usage.json", JSON.stringify(usage, null, 2) + "\n", "utf8");
writeFileSync(
  "content/manifests/topik.json",
  JSON.stringify(
    {
      standardVersion: "TOPIK I–II (NIKL Curriculum)",
      levels: ["1", "2", "3", "4", "5", "6"],
      verifiedHeadwords,
    },
    null,
    2,
  ) + "\n",
  "utf8",
);

const totalWords = lessons.reduce((sum, l) => sum + l.words.length, 0);
const totalExamples = lessons.reduce((sum, l) => sum + l.examples.length, 0);
console.log(
  `Đã tạo giáo trình Kinetopik: ${lessons.length} bài, ${totalWords} từ vựng, ${totalExamples} câu ví dụ bài học, ${usage.length} câu bổ sung, ${speaking.length} tình huống nói.`,
);
