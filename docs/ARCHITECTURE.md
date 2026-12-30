# Kiến trúc Kinetopik

## Tổng quan ngăn xếp kỹ thuật

- **Framework**: Next.js 16 (App Router, React 19, TypeScript strict, Tailwind CSS v4).
- **Cơ sở dữ liệu**: PostgreSQL 17 (chạy trên `127.0.0.1:55437` qua Docker Compose, DB tách biệt `inetopik` và `inetopik_test`) cùng Prisma 7 (`@prisma/adapter-pg`).
- **Xác thực**: Auth.js v5 (Credentials + Argon2id + phiên khách có thể nâng cấp giữ nguyên `userId` + mã khôi phục 1 lần + Google OIDC tùy chọn). Phiên lưu DB hỗ trợ thu hồi ngay khi đổi mật khẩu hoặc đổi vai trò.
- **Lịch ôn tập**: `ts-fsrs` 5.4.2 (tắt fuzz, khóa giao dịch PostgreSQL `pg_advisory_xact_lock` theo người học, hoàn tác phiên bản mới nhất, lưu ngoại tuyến Dexie).

## Các tầng lõi chuyên biệt cho tiếng Hàn (`src/lib/korean/`)

| Mô-đun | Nhiệm vụ |
|---|---|
| `hangul.ts` | Toán học Unicode Hangul (`0xAC00..0xD7A3`), danh mục 40 Jamo kèm tọa độ nét viết, mẹo khẩu hình, 7 âm đại diện Batchim, và bộ ghép chữ ảo **2-Beolsik** hỗ trợ phím QWERTY và xóa ngược từng nét Jamo. |
| `phonology.ts` | Bộ máy **Quy tắc Biến âm chuẩn Hàn Quốc** (연음, 비음화, 유음화, 거센소리되기, 경음화, 구개음화, ㅎ 탈락, 받침 대표음) và chuyển đổi **Revised Romanization** dựa trên âm đọc thực tế. |
| `conjugation.ts` | Bộ chia động/tính từ theo 6 mức lịch sự & thì (`-습니다/ㅂ니다`, `-아요/어요`, quá khứ, tương lai, kính ngữ `-(으)세요`, `반말`) hỗ trợ đủ 7 nhóm bất quy tắc (`ㅂ, ㄷ, ㅅ, 르, 으, ㅎ, ㄹ`) và `하다`; kèm **bộ tách đuôi/tiểu từ** (`deinflectKorean`) cho Phòng Đọc Thông Minh. |
| `contrast.ts` | Kho cặp âm tối thiểu tiếng Hàn cho người Việt (Thường–Căng–Bật hơi, `ㅓ/ㅗ`, `ㅡ/ㅜ`, Batchim, Biến âm). |
| `sino.ts` | Thư viện cầu nối gốc từ Hán–Hàn (`한자어`) sang âm Hán–Việt. |

## API v1 & Bảo mật

- Toàn bộ endpoint trong `src/app/api/v1/[...path]/route.ts` dùng chung tầng service với Server Components (`src/server/services/*`).
- Mọi mutation yêu cầu `Content-Type: application/json`, header `x-kinetopik: 1`, kiểm tra cùng `origin`, xác thực Zod, kiểm tra quyền và khóa giao dịch theo người học.
- Đề thi và câu hỏi ẩn đáp án (`answerJson`) trước khi nộp hoặc chấm lượt; thời gian thi tính theo đồng hồ máy chủ.
