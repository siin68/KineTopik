// Korean Minimal-Pair Ear Training: Plain / Tense / Aspirated stops, confusing vowels, Batchim, and Phonological shifts.

export type ContrastCategory = "laryngeal" | "vowels" | "batchim" | "phonology";

export const CONTRAST_CATEGORIES: { id: ContrastCategory | "all"; label: string; hint: string }[] = [
  { id: "all", label: "Tất cả", hint: "Trộn đủ 4 nhóm âm dễ nhầm của người Việt" },
  { id: "laryngeal", label: "Thường · Căng · Bật hơi", hint: "ㄱ/ㄲ/ㅋ · ㄷ/ㄸ/ㅌ · ㅂ/ㅃ/ㅍ · ㅈ/ㅉ/ㅊ · ㅅ/ㅆ" },
  { id: "vowels", label: "Nguyên âm ㅓ/ㅗ · ㅡ/ㅜ", hint: "Phân biệt khẩu hình tròn môi và dẹt môi" },
  { id: "batchim", label: "Phụ âm cuối (Batchim)", hint: "ㄴ/ㅇ · ㄱ/ㅂ/ㄷ khép cuối âm tiết" },
  { id: "phonology", label: "Biến âm thực tế", hint: "Nối âm · Mũi hóa · Bật hơi hóa trong giao tiếp" },
];

export type ContrastItem = {
  hangul: string;
  pronunciation: string;
  romanization: string;
  meaningVi: string;
};

export type ContrastPair = {
  id: string;
  category: ContrastCategory;
  focus: string;
  tipVi: string;
  a: ContrastItem;
  b: ContrastItem;
};

export const KOREAN_CONTRAST_PAIRS: ContrastPair[] = [
  // 1. Plain vs Tense vs Aspirated (Laryngeal 3-way)
  {
    id: "g-kk-1", category: "laryngeal", focus: "ㄱ vs ㄲ",
    tipVi: "ㄱ đọc nhẹ, giọng trầm ở đầu từ; ㄲ nén hơi thanh quản, chắc và cao giọng hơn.",
    a: { hangul: "가다", pronunciation: "가다", romanization: "gada", meaningVi: "đi" },
    b: { hangul: "까다", pronunciation: "까다", romanization: "kkada", meaningVi: "bóc vỏ" },
  },
  {
    id: "g-k-1", category: "laryngeal", focus: "ㄱ vs ㅋ",
    tipVi: "ㅋ bật luồng gió mạnh từ cổ họng; ㄱ ít hơi hơn nhiều.",
    a: { hangul: "공", pronunciation: "공", romanization: "gong", meaningVi: "quả bóng" },
    b: { hangul: "콩", pronunciation: "콩", romanization: "kong", meaningVi: "hạt đậu" },
  },
  {
    id: "b-pp-1", category: "laryngeal", focus: "ㅂ vs ㅃ",
    tipVi: "ㅂ đầu từ nhẹ và trầm; ㅃ mím môi nén chặt, bật gọn không gió.",
    a: { hangul: "불", pronunciation: "불", romanization: "bul", meaningVi: "lửa / đèn" },
    b: { hangul: "뿔", pronunciation: "뿔", romanization: "ppul", meaningVi: "sừng" },
  },
  {
    id: "b-p-1", category: "laryngeal", focus: "ㅂ vs ㅍ",
    tipVi: "ㅍ bật mạnh luồng hơi khỏi đôi môi (như p tiếng Anh).",
    a: { hangul: "불", pronunciation: "불", romanization: "bul", meaningVi: "lửa" },
    b: { hangul: "풀", pronunciation: "풀", romanization: "pul", meaningVi: "cỏ / keo dán" },
  },
  {
    id: "b-pp-2", category: "laryngeal", focus: "ㅂ vs ㅃ",
    tipVi: "방 (phòng) hơi nhẹ; 빵 (bánh mì) căng dứt khoát và cao giọng.",
    a: { hangul: "방", pronunciation: "방", romanization: "bang", meaningVi: "phòng" },
    b: { hangul: "빵", pronunciation: "빵", romanization: "ppang", meaningVi: "bánh mì" },
  },
  {
    id: "d-tt-1", category: "laryngeal", focus: "ㄷ vs ㄸ",
    tipVi: "달 (mặt trăng) nhẹ; 딸 (con gái) tì lưỡi căng, giọng chắc và cao.",
    a: { hangul: "달", pronunciation: "달", romanization: "dal", meaningVi: "mặt trăng / tháng" },
    b: { hangul: "딸", pronunciation: "딸", romanization: "ttal", meaningVi: "con gái" },
  },
  {
    id: "d-t-1", category: "laryngeal", focus: "ㄷ vs ㅌ",
    tipVi: "ㅌ bật mạnh hơi như 'th' có gió.",
    a: { hangul: "달", pronunciation: "달", romanization: "dal", meaningVi: "mặt trăng" },
    b: { hangul: "탈", pronunciation: "탈", romanization: "tal", meaningVi: "mặt nạ / sự cố" },
  },
  {
    id: "j-jj-1", category: "laryngeal", focus: "ㅈ vs ㅉ",
    tipVi: "자다 (ngủ) đọc nhẹ; 짜다 (mặn) nén căng lưỡi không bật gió.",
    a: { hangul: "자다", pronunciation: "자다", romanization: "jada", meaningVi: "ngủ" },
    b: { hangul: "짜다", pronunciation: "짜다", romanization: "jjada", meaningVi: "mặn" },
  },
  {
    id: "j-ch-1", category: "laryngeal", focus: "ㅈ vs ㅊ",
    tipVi: "ㅊ bật hơi mạnh hơn ㅈ rõ rệt.",
    a: { hangul: "자다", pronunciation: "자다", romanization: "jada", meaningVi: "ngủ" },
    b: { hangul: "차다", pronunciation: "차다", romanization: "chada", meaningVi: "lạnh / đá bóng" },
  },
  {
    id: "s-ss-1", category: "laryngeal", focus: "ㅅ vs ㅆ",
    tipVi: "살 (thịt/tuổi) có hơi nhẹ mềm; 쌀 (gạo) rít căng sắc và cao.",
    a: { hangul: "살", pronunciation: "살", romanization: "sal", meaningVi: "tuổi / da thịt" },
    b: { hangul: "쌀", pronunciation: "쌀", romanization: "ssal", meaningVi: "gạo" },
  },
  {
    id: "s-ss-2", category: "laryngeal", focus: "ㅅ vs ㅆ",
    tipVi: "사다 (mua) nhẹ; 싸다 (rẻ / gói) rít căng.",
    a: { hangul: "사다", pronunciation: "사다", romanization: "sada", meaningVi: "mua" },
    b: { hangul: "싸다", pronunciation: "싸다", romanization: "ssada", meaningVi: "rẻ / đóng gói" },
  },

  // 2. Confusing Vowels (ㅓ/ㅗ, ㅡ/ㅜ, ㅐ/ㅔ)
  {
    id: "v-eo-o-1", category: "vowels", focus: "ㅓ vs ㅗ",
    tipVi: "ㅓ mở miệng dọc, không tròn môi; ㅗ chu tròn môi rõ như 'ô'.",
    a: { hangul: "커피", pronunciation: "커피", romanization: "keopi", meaningVi: "cà phê" },
    b: { hangul: "코피", pronunciation: "코피", romanization: "kopi", meaningVi: "chảy máu cam" },
  },
  {
    id: "v-eo-o-2", category: "vowels", focus: "ㅓ vs ㅗ",
    tipVi: "서울 bắt đầu bằng ㅓ mở; 소울 bắt đầu bằng ㅗ tròn môi.",
    a: { hangul: "어디", pronunciation: "어디", romanization: "eodi", meaningVi: "ở đâu" },
    b: { hangul: "오디", pronunciation: "오디", romanization: "odi", meaningVi: "quả dâu tằm" },
  },
  {
    id: "v-eo-o-3", category: "vowels", focus: "ㅓ vs ㅗ",
    tipVi: "벌 (con ong / hình phạt) không tròn môi; 볼 (má) tròn môi.",
    a: { hangul: "벌", pronunciation: "벌", romanization: "beol", meaningVi: "con ong / bộ đồ" },
    b: { hangul: "볼", pronunciation: "볼", romanization: "bol", meaningVi: "má" },
  },
  {
    id: "v-eu-u-1", category: "vowels", focus: "ㅡ vs ㅜ",
    tipVi: "ㅡ kéo dẹt khóe miệng như 'ư'; ㅜ chu tròn môi ra trước như 'u'.",
    a: { hangul: "글", pronunciation: "글", romanization: "geul", meaningVi: "chữ viết / bài văn" },
    b: { hangul: "굴", pronunciation: "굴", romanization: "gul", meaningVi: "con hàu / hang động" },
  },
  {
    id: "v-eu-u-2", category: "vowels", focus: "ㅡ vs ㅜ",
    tipVi: "크다 (to lớn) môi dẹt; 쿠키 (bánh quy) môi tròn.",
    a: { hangul: "그", pronunciation: "그", romanization: "geu", meaningVi: "đó / anh ấy" },
    b: { hangul: "구", pronunciation: "구", romanization: "gu", meaningVi: "số chín (9)" },
  },
  {
    id: "v-eu-eo-1", category: "vowels", focus: "ㅡ vs ㅓ",
    tipVi: "ㅡ khép miệng dẹt; ㅓ hạ hàm mở rộng hơn.",
    a: { hangul: "쓰다", pronunciation: "쓰다", romanization: "sseuda", meaningVi: "viết / đắng / dùng" },
    b: { hangul: "서다", pronunciation: "서다", romanization: "seoda", meaningVi: "đứng" },
  },

  // 3. Batchim Finals
  {
    id: "bat-n-ng-1", category: "batchim", focus: "Batchim ㄴ vs ㅇ",
    tipVi: "ㄴ đặt đầu lưỡi chạm lợi; ㅇ đóng cuống họng vang mũi như 'ng'.",
    a: { hangul: "반", pronunciation: "반", romanization: "ban", meaningVi: "lớp học / một nửa" },
    b: { hangul: "방", pronunciation: "방", romanization: "bang", meaningVi: "căn phòng" },
  },
  {
    id: "bat-n-ng-2", category: "batchim", focus: "Batchim ㄴ vs ㅇ",
    tipVi: "산 (núi) kết thúc bằng đầu lưỡi; 상 (giải thưởng/bàn) vang cuống họng.",
    a: { hangul: "산", pronunciation: "산", romanization: "san", meaningVi: "ngọn núi" },
    b: { hangul: "상", pronunciation: "상", romanization: "sang", meaningVi: "phần thưởng / cái bàn" },
  },
  {
    id: "bat-m-b-1", category: "batchim", focus: "Batchim ㅁ vs ㅂ",
    tipVi: "Cả hai đều khép môi, nhưng ㅁ rung mũi kéo dài còn ㅂ tắt hơi đột ngột.",
    a: { hangul: "밤", pronunciation: "밤", romanization: "bam", meaningVi: "ban đêm / hạt dẻ" },
    b: { hangul: "밥", pronunciation: "밥", romanization: "bap", meaningVi: "cơm" },
  },
  {
    id: "bat-k-n-1", category: "batchim", focus: "Batchim ㄱ vs ㄴ",
    tipVi: "국 (canh) đóng cuống họng tắt hơi; 군 vang mũi đầu lưỡi.",
    a: { hangul: "국", pronunciation: "국", romanization: "guk", meaningVi: "món canh" },
    b: { hangul: "군", pronunciation: "군", romanization: "gun", meaningVi: "huyện / quân đội" },
  },
  {
    id: "bat-l-n-1", category: "batchim", focus: "Batchim ㄹ vs ㄴ",
    tipVi: "Batchim ㄹ uốn nhẹ đầu lưỡi (như l); ㄴ chạm lợi vang mũi.",
    a: { hangul: "말", pronunciation: "말", romanization: "mal", meaningVi: "lời nói / con ngựa" },
    b: { hangul: "만", pronunciation: "만", romanization: "man", meaningVi: "mười nghìn (vạn)" },
  },

  // 4. Real Phonology Shifts
  {
    id: "ph-liaison-1", category: "phonology", focus: "Nối âm vs Không nối",
    tipVi: "음악 nối ㅁ sang 악 thành [으막], còn 엄마 đọc hai âm ㅁ rõ.",
    a: { hangul: "음악", pronunciation: "으막", romanization: "eumak", meaningVi: "âm nhạc" },
    b: { hangul: "엄마", pronunciation: "엄마", romanization: "eomma", meaningVi: "mẹ" },
  },
  {
    id: "ph-nasal-1", category: "phonology", focus: "Mũi hóa ㅂ+ㄴ → ㅁ+ㄴ",
    tipVi: "입니다 đọc là [임니다], không đọc b-n rời nhau!",
    a: { hangul: "입니다", pronunciation: "임니다", romanization: "imnida", meaningVi: "là (trang trọng)" },
    b: { hangul: "입니", pronunciation: "임니", romanization: "imni", meaningVi: "mặc à? (thân mật)" },
  },
  {
    id: "ph-palatal-1", category: "phonology", focus: "Vòm hóa ㅌ+이 → 치",
    tipVi: "같이 biến âm thành [가치] (cùng nhau), nghe giống 가치 (giá trị).",
    a: { hangul: "같이", pronunciation: "가치", romanization: "gachi", meaningVi: "cùng nhau" },
    b: { hangul: "가지", pronunciation: "가지", romanization: "gaji", meaningVi: "quả cà tím / cành cây" },
  },
  {
    id: "ph-asp-1", category: "phonology", focus: "Bật hơi hóa ㅎ+ㄷ → ㅌ",
    tipVi: "좋다 đọc là [조타] (bật hơi ㅌ), khác với 조다.",
    a: { hangul: "좋다", pronunciation: "조타", romanization: "jota", meaningVi: "tốt / thích" },
    b: { hangul: "자다", pronunciation: "자다", romanization: "jada", meaningVi: "ngủ" },
  },
  {
    id: "ph-tense-1", category: "phonology", focus: "Căng âm ㄱ+ㄱ → ㄱ+ㄲ",
    tipVi: "학교 đọc là [학꾜], phụ âm ㄱ thứ hai tự động đọc căng thành ㄲ!",
    a: { hangul: "학교", pronunciation: "학꾜", romanization: "hakgyo", meaningVi: "trường học" },
    b: { hangul: "하고", pronunciation: "하고", romanization: "hago", meaningVi: "và / với" },
  },
  {
    id: "ph-liquid-1", category: "phonology", focus: "Nhũ âm hóa ㄴ+ㄹ → ㄹ+ㄹ",
    tipVi: "연락 biến thành [열락] hai âm ㄹ mềm nối tiếp nhau.",
    a: { hangul: "연락", pronunciation: "열락", romanization: "yeollak", meaningVi: "liên lạc" },
    b: { hangul: "연습", pronunciation: "연습", romanization: "yeonseup", meaningVi: "luyện tập" },
  },
];

export type ContrastQuestion = {
  id: string;
  pair: ContrastPair;
  targetSide: "a" | "b";
  flipped: boolean;
  retry?: boolean;
};

export function pickContrastRound(
  pairs: ContrastPair[],
  category: ContrastCategory | "all",
  count = 10,
): ContrastQuestion[] {
  const pool =
    category === "all" ? pairs : pairs.filter((p) => p.category === category);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length)).map((pair, idx) => ({
    id: `${pair.id}-${idx}`,
    pair,
    targetSide: Math.random() < 0.5 ? "a" : "b",
    flipped: Math.random() < 0.5,
  }));
}
