# Kinetopik

Ứng dụng Next.js fullstack chuyên nghiệp giúp người Việt học tiếng Hàn vững từ gốc — từ 40 ký tự Hangul, quy tắc biến âm chuẩn và chia đuôi kính ngữ đến luyện thi TOPIK I–II (Cấp 1–6), giao tiếp đời sống, văn phòng công ty Hàn và nhà máy / EPS-TOPIK.

Có thể học thử ngay với phiên khách không cần tài khoản; khi đăng ký tài khoản từ phiên khách, toàn bộ tiến độ bài học, thẻ FSRS và sổ tay được giữ nguyên.

## Điểm nhấn phương pháp học thiết kế riêng cho tiếng Hàn

1. **Hangul 40, Ghép khối Jamo & Bảng tập viết thứ tự nét** (`/hangul`, `/practice/writing`):
   - Đủ 14 phụ âm cơ bản, 5 phụ âm căng (`쌍자음`), 10 nguyên âm cơ bản, 11 nguyên âm ghép kèm mẹo khẩu hình theo nguyên lý Huấn Dân Chính Âm và 7 âm đại diện Batchim.
   - Máy ghép khối tương tác (`초성 + 중성 + 받침 → 한`) và bảng tập tô thứ tự nét trực tiếp trên màn hình.
2. **Bộ máy phân tích Biến âm tiếng Hàn tự động `[발음]`** (`src/lib/korean/phonology.ts`):
   - Tự động tính cách đọc chuẩn (표준발음법) cho nối âm (`한국어 → [한구거]`), mũi hóa (`감사합니다 → [감사함니다]`), nhũ âm hóa (`연락 → [열락]`), bật hơi hóa (`축하 → [추카]`, `좋다 → [조타]`), căng âm (`학교 → [학꾜]`), vòm hóa (`같이 → [가치]`), lược `ㅎ` (`좋아요 → [조아요]`) và giải thích chi tiết từng luật bằng tiếng Việt.
3. **Luyện tai 3 bậc phụ âm & Nguyên âm dễ nhầm** (`/practice/listening?tab=contrast`):
   - Cặp âm tối thiểu cho Thường–Căng–Bật hơi (`ㄱ/ㄲ/ㅋ`, `ㄷ/ㄸ/ㅌ`, `ㅂ/ㅃ/ㅍ`, `ㅈ/ㅉ/ㅊ`, `ㅅ/ㅆ`), nguyên âm (`ㅓ/ㅗ`, `ㅡ/ㅜ`), Batchim (`ㄴ/ㅇ`, `ㅁ/ㅂ`) và biến âm thực tế; kèm **Phản xạ nghe 5 giây** và **Shadowing 3 nhịp**.
4. **Phòng Chia đuôi & Kính ngữ tự động** (`/practice/conjugation`):
   - Bảng chia 6 dạng (`-습니다/ㅂ니다`, `-아요/어요`, quá khứ `-았/었어요`, tương lai `-(으)ㄹ 거예요`, kính ngữ `-(으)세요`, `반말`) hỗ trợ đầy đủ 7 nhóm bất quy tắc (`ㅂ, ㄷ, ㅅ, 르, 으, ㅎ, ㄹ`) và `하다`, kèm bài luyện chia đuôi phản xạ.
5. **Cầu nối Hán–Hàn (Hán–Việt) & Từ điển 54.606 mục NIKL KRDICT** (`/dictionary`, `/practice/reading`):
   - Gắn gốc Hanja và âm Hán–Việt (vd: `학교 · 學校 · Học hiệu`, `안전 · 安全 · An toàn`) giúp người Việt nhớ nhanh từ TOPIK.
   - **Phòng Đọc Thông Minh** tự tách tiểu từ (`은/는/이/가/에서/으로...`) và đuôi động từ (`-았어요/-습니다/-해요...`) để tra nguyên thể trên kho 54.606 mục KRDICT Hàn–Việt, hiển thị `[발음]` và bảng chia đuôi ngay khi chạm từ.
6. **Hoa đăng Jinju — Trò chơi gõ nhanh Hangul 2-Beolsik / Latin** (`/games/typing`):
   - Tích hợp sẵn bàn phím ảo Hangul 2-Beolsik tự ghép khối ngay bằng phím QWERTY (không cần cài bộ gõ tiếng Hàn), đồng thời có chế độ phiên âm Latin cho người mới và theo dõi từ gõ sai trong Sổ tay.
7. **Lịch ôn tập giãn cách FSRS 5, Nhớ từ – Nói câu & Học vượt chặng**:
   - Đầy đủ `/review`, `/memory/[slug]`, `/advance/[slug]`, `/exams` (Đánh giá đầu vào, Thi thử TOPIK I, Thi thử EPS-TOPIK), `/notebook`, `/progress`, `/admin` và `/admin/imports`.

## Chạy trên Windows

Cần Node 22+, `pnpm` 12+ và Docker Desktop chạy Linux containers. PostgreSQL chạy riêng trên cổng `127.0.0.1:55437` (không xung đột với KineHSK ở cổng `55436`).

```powershell
pnpm install
node scripts/setup.mjs
docker compose up -d --wait db
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Mở [http://localhost:3000](http://localhost:3000). Kiểm tra kết nối DB tại [http://localhost:3000/api/v1/health](http://localhost:3000/api/v1/health).

## Kiểm thử & Xác minh

```powershell
pnpm data:coverage
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm test:e2e
```

## Tài khoản & Quản trị

- Đăng ký bằng email và mật khẩu (tối thiểu 10 ký tự), nhận mã khôi phục một lần.
- Cấp quyền quản trị trên máy chủ cục bộ: `pnpm user:role EMAIL_DA_DANG_KY ADMIN`.
- Chi tiết kiến trúc xem [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), nguồn học liệu và giấy phép xem [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).
