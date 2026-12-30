"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Gamepad2, Heart, Keyboard, Mic } from "lucide-react";
import { api, notify } from "@/lib/client";
import { WordLine, type SenseRow } from "./words";
import { AudioButton } from "@/features/lesson/audio";
import { PhoneticBadge } from "@/components/common";

type SpeechRow = {
  id: string;
  hangul: string;
  pronunciation: string;
  romanization: string;
  translationVi: string | null;
  misses: number;
  streak: number;
  ruleTags: string[];
};

type TypingRow = {
  cardId: string;
  hangul: string;
  pronunciation: string;
  romanization: string;
  meaningVi: string;
  wrong: number;
  skips: number;
  needsHangul: boolean;
};

export function NotebookView({
  initialTab,
  savedWords,
  speechItems,
  typingItems,
}: {
  initialTab: "saved" | "speech" | "typing";
  savedWords: { senseId: string; note: string; tag: string; sense: SenseRow }[];
  speechItems: SpeechRow[];
  typingItems: TypingRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [busy, setBusy] = useState(false);

  async function playSelected(ids: string[]) {
    if (!ids.length || busy) return;
    setBusy(true);
    try {
      const res = await api<{ setId: string }>("me/typing", {
        action: "select",
        requestId: crypto.randomUUID(),
        ids: ids.slice(0, 500),
      });
      router.push(`/games/typing?set=${encodeURIComponent(res.setId)}`);
    } catch (e) {
      notify(e);
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="between">
        <div className="rail" role="tablist" aria-label="Nhóm Sổ tay">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "saved"}
            className={tab === "saved" ? "active" : ""}
            onClick={() => setTab("saved")}
          >
            <Heart size={16} /> Yêu thích ({savedWords.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "speech"}
            className={tab === "speech" ? "active" : ""}
            onClick={() => setTab("speech")}
          >
            <Mic size={16} /> Cần sửa phát âm (
            {speechItems.filter((x) => x.streak < 2).length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "typing"}
            className={tab === "typing" ? "active" : ""}
            onClick={() => setTab("typing")}
          >
            <Keyboard size={16} /> Gõ lại ({typingItems.length})
          </button>
        </div>

        {(savedWords.length > 0 || typingItems.length > 0) && (
          <button
            type="button"
            className="btn alt"
            disabled={busy}
            onClick={() =>
              playSelected(
                tab === "typing" && typingItems.length
                  ? typingItems.map((t) => t.cardId)
                  : savedWords.map((w) => w.senseId),
              )
            }
          >
            <Gamepad2 size={18} /> Chơi Hoa đăng Jinju với nhóm này
          </button>
        )}
      </div>

      {tab === "saved" && (
        <section className="panel stack">
          {savedWords.length === 0 ? (
            <p>
              Bạn chưa lưu từ nào. Nhấn biểu tượng trái tim bên cạnh từ trong bài
              học hoặc <Link href="/dictionary" className="textlink">Từ điển</Link> để thêm vào đây.
            </p>
          ) : (
            <div>
              {savedWords.map((w) => (
                <WordLine key={w.senseId} sense={w.sense} saved />
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "speech" && (
        <section className="panel stack">
          {speechItems.length === 0 ? (
            <p>
              Chưa có lỗi phát âm nào được ghi nhận. Hãy mở{" "}
              <Link href="/practice/speaking" className="textlink">
                Luyện nói & Phát âm
              </Link>{" "}
              để kiểm tra giọng đọc của bạn.
            </p>
          ) : (
            <div>
              {speechItems.map((item) => (
                <div className="line" key={item.id}>
                  <div className="grow">
                    <div className="row" style={{ gap: 8 }}>
                      <strong lang="ko" style={{ fontSize: "1.3rem" }}>
                        {item.hangul}
                      </strong>
                      <PhoneticBadge
                        written={item.hangul}
                        pronounced={item.pronunciation}
                      />
                      <span className="chip">
                        {item.streak >= 2
                          ? "Đã sửa ✓"
                          : `Sai ${item.misses} lượt · Chuỗi đúng ${item.streak}/2`}
                      </span>
                    </div>
                    {item.translationVi && <p>{item.translationVi}</p>}
                  </div>
                  <AudioButton text={item.hangul} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "typing" && (
        <section className="panel stack">
          {typingItems.length === 0 ? (
            <p>
              Tuyệt vời! Bạn không còn từ nào gõ sai trong Hoa đăng Jinju.
            </p>
          ) : (
            <div>
              {typingItems.map((item) => (
                <div className="line" key={item.cardId}>
                  <div className="grow">
                    <div className="row" style={{ gap: 8 }}>
                      <strong lang="ko" style={{ fontSize: "1.3rem" }}>
                        {item.hangul}
                      </strong>
                      <strong>{item.romanization}</strong>
                      <PhoneticBadge
                        written={item.hangul}
                        pronounced={item.pronunciation}
                      />
                      <span className="sand chip">
                        Sai {item.wrong} · Bỏ qua {item.skips}
                      </span>
                    </div>
                    <p>{item.meaningVi}</p>
                  </div>
                  <AudioButton text={item.hangul} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
