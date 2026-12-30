# Học liệu và nguồn dữ liệu · Kinetopik

## 1. Từ điển tra cứu mở NIKL KRDICT Hàn–Việt

- **Nguồn gốc**: *한국어기초사전* (Korean Learners' Dictionary — phiên bản tiếng Việt) do Viện Ngôn ngữ Quốc gia Hàn Quốc (**국립국어원 · NIKL**) phát hành tại [https://krdict.korean.go.kr/vie/mainAction](https://krdict.korean.go.kr/vie/mainAction).
- **Gói phân phối mã nguồn mở**: [Lyroxide/yomitan-ko-dic v2.0.0](https://github.com/Lyroxide/yomitan-ko-dic/releases/tag/2.0.0) (`KO-VI.KRDICT.-.no.examples.261203.zip`, nguồn dữ liệu `2026-10-19`, SHA-256 `bd7fa217df82bd076db1de721e3081c05c24908b162cc9c38de54bb49fce1a19`).
- **Giấy phép**: [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/).
- **Quy mô đã đóng gói**: `54.606` nghĩa · `49.817` mục từ Hangul riêng biệt trong `content/krdict/entries.tsv.gz` (3,66 MB), kiểm tra toàn vẹn bằng SHA-256 trong `content/krdict/manifest.json`.
- **Tái tạo**: `pnpm data:pack-krdict [duong-dan-zip]`.
- **Phạm vi**: Chỉ dùng cho tính năng tra từ điển mở rộng và Phòng Đọc Thông Minh; không nhập tự động vào đề thi hay bài học cốt lõi.

## 2. Giáo trình cốt lõi Kinetopik

- **24 bài học** (`content/lessons.json`):
  - **Nền tảng Hangul & Biến âm** (3 bài): 10 nguyên âm & ghép khối, Phụ âm Thường–Căng–Bật hơi, Batchim & 5 quy tắc biến âm vàng.
  - **TOPIK I & II** (12 bài — 2 bài cho mỗi cấp từ Cấp 1 đến Cấp 6): Chào hỏi, Thời gian, Mua sắm, Giao thông, Du lịch & Kế hoạch, Sức khỏe, Văn hóa & Kính ngữ, Nguyên nhân & Tin tức, Kinh tế & Môi trường, Lập luận, Chuyên luận xã hội, Thành ngữ bốn chữ (`사자성어`).
  - **Đời sống** (3 bài): Quán ăn Hàn Quốc, Gia đình & Kính ngữ, Thuê nhà & Phân loại rác.
  - **Văn phòng công ty Hàn** (2 bài): Email & Kính ngữ công sở, Họp nhóm & Phỏng vấn.
  - **Nhà máy & EPS-TOPIK** (4 bài): Ca làm & Tăng ca, An toàn lao động, Quy trình QC & Hàng lỗi, Báo cáo sự cố & Kho vận.
- **Số liệu khởi tạo**: 40 ký tự Hangul Jamo có nét viết và mẹo khẩu hình, 240 từ vựng cốt lõi (kèm Hanja, âm Hán–Việt, `[발음]`, lớp bất quy tắc), 120 câu ví dụ hội thoại, 22 câu bổ sung (`content/usage.json`), 72 tình huống luyện nói (`content/speaking.json`), 3 đoạn đọc học thuật TOPIK II (`content/academic.json`), 288 bài tập đa dạng và 3 đề thi thử (Đánh giá đầu vào, TOPIK I, EPS-TOPIK).
- **Trạng thái thẩm định**: Giáo trình tự biên soạn cho Kinetopik, đối chiếu kỹ thuật tự động với NIKL KRDICT và quy tắc phát âm chuẩn; chưa thay thế chứng chỉ TOPIK chính thức.

## 3. Âm thanh phát âm tiếng Hàn (`public/audio/ko-v1`)

- Các tệp MP3 tiếng Hàn được đóng gói cục bộ trong `public/audio/ko-v1/` kèm bảng mã FNV-1a trong `content/korean-audio.json`, giúp phát âm mượt trên mọi trình duyệt kể cả khi thiết bị chưa cài bộ giọng `ko-KR`.
- Trình phát ưu tiên tệp bài học → giọng hệ thống người học chọn → MP3 đóng gói cục bộ → giọng trình duyệt `ko-KR` dự phòng.

## 4. Minh họa giao diện

- Các ảnh nền văn hóa Hàn Quốc (`public/gyeongbokgung-hero.jpg`, `public/topics.jpg`, `public/jinju-lanterns.jpg`) và biểu tượng `public/kinetopik.svg` được tạo riêng cho Kinetopik và lưu tĩnh trong `public/`. Ứng dụng không gọi API tạo ảnh khi chạy.
