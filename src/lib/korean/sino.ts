// Curated high-frequency Sino-Korean (한자어 / Hán–Hàn) root explorer tailored for Vietnamese learners.
// ~60% of TOPIK vocabulary shares direct Sino-Vietnamese cognates, dramatically accelerating retention.

export type SinoRoot = {
  hangul: string;
  hanja: string;
  sinoVi: string;
  meaningVi: string;
  examples: { word: string; hanja: string; sinoVi: string; meaningVi: string }[];
};

export const SINO_KOREAN_ROOTS: SinoRoot[] = [
  {
    hangul: "학", hanja: "學", sinoVi: "HỌC", meaningVi: "học tập, học thuật",
    examples: [
      { word: "학교", hanja: "學校", sinoVi: "Học hiệu", meaningVi: "trường học" },
      { word: "학생", hanja: "學生", sinoVi: "Học sinh", meaningVi: "học sinh, sinh viên" },
      { word: "대학", hanja: "大學", sinoVi: "Đại học", meaningVi: "trường đại học" },
      { word: "입학", hanja: "入學", sinoVi: "Nhập học", meaningVi: "nhập học" },
    ],
  },
  {
    hangul: "생", hanja: "生", sinoVi: "SINH", meaningVi: "sống, sinh ra, sản xuất",
    examples: [
      { word: "생활", hanja: "生活", sinoVi: "Sinh hoạt", meaningVi: "cuộc sống, sinh hoạt" },
      { word: "생산", hanja: "生産", sinoVi: "Sinh sản", meaningVi: "sản xuất" },
      { word: "선생님", hanja: "先生", sinoVi: "Tiên sinh", meaningVi: "giáo viên, thầy/cô" },
      { word: "생일", hanja: "生日", sinoVi: "Sinh nhật", meaningVi: "ngày sinh nhật" },
    ],
  },
  {
    hangul: "회", hanja: "會", sinoVi: "HỘI", meaningVi: "gặp gỡ, tổ chức, cuộc họp",
    examples: [
      { word: "회사", hanja: "會社", sinoVi: "Hội xã", meaningVi: "công ty" },
      { word: "회의", hanja: "會議", sinoVi: "Hội nghị", meaningVi: "cuộc họp" },
      { word: "사회", hanja: "社會", sinoVi: "Xã hội", meaningVi: "xã hội" },
      { word: "기회", hanja: "機會", sinoVi: "Cơ hội", meaningVi: "cơ hội" },
    ],
  },
  {
    hangul: "안", hanja: "安", sinoVi: "AN", meaningVi: "bình an, yên ổn",
    examples: [
      { word: "안전", hanja: "安全", sinoVi: "An toàn", meaningVi: "sự an toàn" },
      { word: "안녕", hanja: "安寧", sinoVi: "An ninh", meaningVi: "bình an (chào hỏi)" },
      { word: "안심", hanja: "安心", sinoVi: "An tâm", meaningVi: "yên tâm" },
      { word: "안정", hanja: "安定", sinoVi: "An định", meaningVi: "ổn định" },
    ],
  },
  {
    hangul: "전", hanja: "電", sinoVi: "ĐIỆN", meaningVi: "điện năng, thiết bị điện",
    examples: [
      { word: "전화", hanja: "電話", sinoVi: "Điện thoại", meaningVi: "điện thoại" },
      { word: "전기", hanja: "電氣", sinoVi: "Điện khí", meaningVi: "điện" },
      { word: "전자", hanja: "電子", sinoVi: "Điện tử", meaningVi: "điện tử" },
      { word: "전철", hanja: "電鐵", sinoVi: "Điện thiết", meaningVi: "tàu điện" },
    ],
  },
  {
    hangul: "공", hanja: "工", sinoVi: "CÔNG", meaningVi: "công việc, kỹ thuật, công nghiệp",
    examples: [
      { word: "공장", hanja: "工場", sinoVi: "Công trường", meaningVi: "nhà máy, công xưởng" },
      { word: "공구", hanja: "工具", sinoVi: "Công cụ", meaningVi: "dụng cụ" },
      { word: "공정", hanja: "工程", sinoVi: "Công trình", meaningVi: "quy trình sản xuất" },
      { word: "공사", hanja: "工事", sinoVi: "Công sự", meaningVi: "thi công, công trình" },
    ],
  },
  {
    hangul: "실", hanja: "室", sinoVi: "THẤT", meaningVi: "phòng, buồng chức năng",
    examples: [
      { word: "사무실", hanja: "事務室", sinoVi: "Sự vụ thất", meaningVi: "văn phòng làm việc" },
      { word: "교실", hanja: "敎室", sinoVi: "Giáo thất", meaningVi: "phòng học" },
      { word: "화장실", hanja: "化粧室", sinoVi: "Hóa trang thất", meaningVi: "nhà vệ sinh" },
      { word: "회의실", hanja: "會議室", sinoVi: "Hội nghị thất", meaningVi: "phòng họp" },
    ],
  },
  {
    hangul: "근", hanja: "勤", sinoVi: "CẦN", meaningVi: "làm việc, chuyên cần, ca kíp",
    examples: [
      { word: "출근", hanja: "出勤", sinoVi: "Xuất cần", meaningVi: "đi làm" },
      { word: "퇴근", hanja: "退勤", sinoVi: "Thoái cần", meaningVi: "tan làm" },
      { word: "야근", hanja: "夜勤", sinoVi: "Dạ cần", meaningVi: "tăng ca đêm" },
      { word: "근무", hanja: "勤務", sinoVi: "Cần vụ", meaningVi: "công tác, làm việc" },
    ],
  },
  {
    hangul: "품", hanja: "品", sinoVi: "PHẨM", meaningVi: "hàng hóa, chất lượng",
    examples: [
      { word: "품질", hanja: "品質", sinoVi: "Phẩm chất", meaningVi: "chất lượng" },
      { word: "제품", hanja: "製品", sinoVi: "Chế phẩm", meaningVi: "sản phẩm" },
      { word: "불량품", hanja: "不良品", sinoVi: "Bất lương phẩm", meaningVi: "hàng lỗi" },
      { word: "부품", hanja: "部品", sinoVi: "Bộ phẩm", meaningVi: "linh kiện, phụ tùng" },
    ],
  },
  {
    hangul: "시", hanja: "時", sinoVi: "THỜI", meaningVi: "thời gian, giờ giấc",
    examples: [
      { word: "시간", hanja: "時間", sinoVi: "Thời gian", meaningVi: "thời gian, tiếng đồng hồ" },
      { word: "시계", hanja: "時計", sinoVi: "Thời kế", meaningVi: "đồng hồ" },
      { word: "출발시간", hanja: "出發時間", sinoVi: "Xuất phát thời gian", meaningVi: "giờ khởi hành" },
      { word: "동시", hanja: "同時", sinoVi: "Đồng thời", meaningVi: "cùng lúc" },
    ],
  },
];
