"use client";
import { useState } from "react";
import Link from "next/link";
import { RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { api, notify } from "@/lib/client";
import { AudioButton } from "@/features/lesson/audio";
import { PhoneticBadge, SinoBadge } from "@/components/common";
import { localDb } from "@/features/lesson/local";

export type DueCard = {
  id: string;
  version: number;
  direction: string;
  intervals: number[];
  sense: {
    id: string;
    pronunciation: string;
    romanization: string;
    sinoVi: string | null;
    meaningVi: string;
    pos: string;
    word: { hangul: string; hanja: string };
    examples: {
      text: string;
      pronunciation: string;
      romanization: string;
      translationVi: string;
    }[];
  };
};

function formatInterval(ms: number) {
  const mins = Math.max(1, Math.round(ms / 60000));
  if (mins < 60) return `${mins} phút`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} giờ`;
  const days = Math.round(hours / 24);
  return `${days} ngày`;
}

const RATINGS = [
  { rating: 1, label: "Quên", hint: "Ôn lại sớm" },
  { rating: 2, label: "Khó", hint: "Còn ngập ngừng" },
  { rating: 3, label: "Nhớ tốt", hint: "Đúng nhịp FSRS" },
  { rating: 4, label: "Rất dễ", hint: "Giãn lịch dài" },
] as const;

export function ReviewCards({
  initialCards,
  userId,
}: {
  initialCards: DueCard[];
  userId: string;
}) {
  const [cards, setCards] = useState(initialCards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastRated, setLastRated] = useState<{
    card: DueCard;
    nextVersion: number;
    index: number;
  } | null>(null);

  const current = cards[index];

  async function submitRating(rating: number) {
    if (!current || busy) return;
    setBusy(true);
    const requestId = crypto.randomUUID();
    try {
      const res = await api<{ version: number; dueAt: string }>(
        `reviews/${current.id}/rate`,
        {
          requestId,
          expectedVersion: current.version,
          rating,
        },
      );
      setLastRated({ card: current, nextVersion: res.version, index });
      setFlipped(false);
      setIndex((i) => i + 1);
    } catch (e) {
      if (!navigator.onLine) {
        await localDb()?.pendingReviews.add({
          userId,
          cardId: current.id,
          expectedVersion: current.version,
          rating,
          requestId,
          createdAt: new Date().getTime(),
        });
        toast.info("Đang ngoại tuyến · Đã lưu đánh giá để tự đồng bộ.");
        setFlipped(false);
        setIndex((i) => i + 1);
      } else {
        notify(e);
      }
    } finally {
      setBusy(false);
    }
  }

  async function undoLast() {
    if (!lastRated || busy) return;
    setBusy(true);
    try {
      const res = await api<{ version: number }>(
        `reviews/${lastRated.card.id}/undo`,
        {
          requestId: crypto.randomUUID(),
          expectedVersion: lastRated.nextVersion,
        },
      );
      setCards((prev) =>
        prev.map((c, idx) =>
          idx === lastRated.index ? { ...c, version: res.version } : c,
        ),
      );
      setIndex(lastRated.index);
      setFlipped(false);
      setLastRated(null);
      toast.success("Đã hoàn tác lượt đánh giá vừa rồi.");
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }

  if (!current) {
    return (
      <div className="panel empty stack">
        <Sparkles size={32} className="primary" />
        <h2>Bạn đã hoàn thành hết thẻ đến hạn!</h2>
        <p>
          Thuật toán FSRS sẽ tự động đưa các thẻ quay lại đúng thời điểm bạn sắp
          quên.
        </p>
        <div className="row">
          {lastRated && (
            <button type="button" className="btn outline" onClick={undoLast}>
              <Undo2 size={18} /> Hoàn tác thẻ cuối
            </button>
          )}
          <Link href="/dashboard" className="btn">
            Về Phòng học
          </Link>
          <Link href="/games/typing" className="btn alt">
            Chơi Hoa đăng Jinju
          </Link>
        </div>
      </div>
    );
  }

  const s = current.sense;
  const ex = s.examples[0];
  const isSay = current.direction === "SAY";

  return (
    <div className="narrow stack">
      <div className="between">
        <small>
          Thẻ {index + 1} / {cards.length} ·{" "}
          {isSay ? "Ôn nói câu (SAY)" : "Ôn nhận diện (FSRS)"}
        </small>
        {lastRated && (
          <button
            type="button"
            className="textlink"
            disabled={busy}
            onClick={undoLast}
          >
            <Undo2 size={16} /> Hoàn tác thẻ trước
          </button>
        )}
      </div>

      <article className="panel task stack">
        <div className="eyebrow">
          <span /> {isSay ? "Tự nói câu tiếng Hàn" : s.pos}
        </div>
        {isSay ? (
          <>
            <h2>{ex?.translationVi ?? s.meaningVi}</h2>
            <p>Hãy thử tự nói câu tiếng Hàn trước khi lật thẻ kiểm tra.</p>
          </>
        ) : (
          <>
            <div className="hangul" lang="ko">
              {s.word.hangul}
            </div>
            <AudioButton text={s.word.hangul} label="Nghe phát âm" />
          </>
        )}

        {!flipped ? (
          <button
            type="button"
            className="btn"
            style={{ marginTop: 12 }}
            onClick={() => setFlipped(true)}
          >
            Lật xem đáp án & Biến âm
          </button>
        ) : (
          <div
            className="stack"
            style={{
              width: "100%",
              marginTop: 12,
              paddingTop: 18,
              borderTop: "1px solid var(--border)",
              textAlign: "left",
            }}
          >
            <div className="between">
              <div>
                <h2 lang="ko">{s.word.hangul}</h2>
                <div className="row" style={{ gap: 8, marginTop: 4 }}>
                  <strong>{s.romanization}</strong>
                  <PhoneticBadge
                    written={s.word.hangul}
                    pronounced={s.pronunciation}
                  />
                  <SinoBadge hanja={s.word.hanja} sinoVi={s.sinoVi} />
                </div>
              </div>
              <AudioButton text={s.word.hangul} />
            </div>
            <p style={{ fontSize: "1.08rem", color: "var(--foreground)", fontWeight: 600 }}>
              {s.meaningVi}
            </p>
            {ex && (
              <div
                style={{
                  background: "var(--background)",
                  padding: 14,
                  borderRadius: 12,
                }}
              >
                <div className="between">
                  <div>
                    <div lang="ko" style={{ fontWeight: 600, fontSize: "1.05rem" }}>
                      {ex.text}
                    </div>
                    <small>
                      [{ex.pronunciation}] · {ex.romanization}
                    </small>
                    <p>{ex.translationVi}</p>
                  </div>
                  <AudioButton text={ex.text} />
                </div>
              </div>
            )}
            <div className="tiles review-grades" style={{ gridTemplateColumns: "repeat(4, minmax(0,1fr))" }}>
              {RATINGS.map((item, idx) => (
                <button
                  key={item.rating}
                  type="button"
                  className="tile"
                  disabled={busy}
                  onClick={() => submitRating(item.rating)}
                >
                  <strong>{item.label}</strong>
                  <small>{formatInterval(current.intervals[idx] ?? 60000)}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </article>
      <div className="between">
        <Link href={`/words/${s.id}`} className="textlink">
          Xem chi tiết từ & bảng chia đuôi
        </Link>
        {flipped && (
          <button
            type="button"
            className="textlink"
            onClick={() => setFlipped(false)}
          >
            <RotateCcw size={15} /> Úp lại
          </button>
        )}
      </div>
    </div>
  );
}
