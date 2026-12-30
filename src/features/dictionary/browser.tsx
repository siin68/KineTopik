"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Search } from "lucide-react";
import type { ReferencePage } from "@/server/services/krdict";
import { WordLine, type SenseRow } from "./words";
import { AudioButton } from "@/features/lesson/audio";
import { PhoneticBadge } from "@/components/common";
import { tracks } from "@/lib/validation";

export function DictionaryBrowser({
  initialQuery,
  initialLevel,
  initialTag,
  initialSource,
  items,
  reference,
  savedIds,
}: {
  initialQuery: string;
  initialLevel: string;
  initialTag: string;
  initialSource: string;
  items: SenseRow[];
  reference: ReferencePage | null;
  savedIds: string[];
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [level, setLevel] = useState(initialLevel);
  const [tag, setTag] = useState(initialTag);
  const [source, setSource] = useState(initialSource);
  const savedSet = new Set(savedIds);

  function go(
    nextQ = q,
    nextLevel = level,
    nextTag = tag,
    nextSource = source,
    refPage = 1,
  ) {
    const p = new URLSearchParams();
    if (nextQ.trim()) p.set("q", nextQ.trim());
    if (nextLevel) p.set("level", nextLevel);
    if (nextTag) p.set("tag", nextTag);
    if (nextSource) p.set("source", nextSource);
    if (refPage > 1) p.set("refPage", String(refPage));
    router.push("/dictionary" + (p.toString() ? "?" + p.toString() : ""));
  }

  return (
    <div className="stack">
      <search>
        <form
          className="panel filters"
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
        >
          <input
            type="search"
            name="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nhập Hangul (한국어), phiên âm (gamsahamnida), Hán–Việt (an toàn) hoặc nghĩa Việt…"
            aria-label="Từ khóa tra từ điển Hàn–Việt"
          />
          <select
            aria-label="Lọc cấp TOPIK"
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              go(q, e.target.value, tag, source);
            }}
          >
            <option value="">Mọi cấp TOPIK</option>
            {["1", "2", "3", "4", "5", "6"].map((lv) => (
              <option key={lv} value={lv}>
                TOPIK {lv}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc chủ đề"
            value={tag}
            onChange={(e) => {
              setTag(e.target.value);
              go(q, level, e.target.value, source);
            }}
          >
            <option value="">Mọi chủ đề</option>
            {Object.entries(tracks).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Nguồn từ điển"
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              go(q, level, tag, e.target.value);
            }}
          >
            <option value="">Tất cả nguồn</option>
            <option value="krdict">Chỉ NIKL KRDICT (54k)</option>
          </select>
          <button type="submit" className="btn">
            <Search size={18} /> Tra từ
          </button>
        </form>
      </search>

      {items.length > 0 && (
        <section className="panel stack">
          <div className="between">
            <h2>Học liệu Kinetopik ({items.length})</h2>
            <small>Từ có đầy đủ bài học, ví dụ, chia đuôi và lịch ôn FSRS</small>
          </div>
          <div>
            {items.map((sense) => (
              <WordLine
                key={sense.id}
                sense={sense}
                saved={savedSet.has(sense.id)}
              />
            ))}
          </div>
        </section>
      )}

      {reference && (
        <section className="panel stack">
          <div className="between">
            <div>
              <h2 className="row">
                <BookOpen size={20} className="primary" /> Từ điển mở NIKL KRDICT
                Hàn–Việt ({reference.total.toLocaleString("vi-VN")} kết quả)
              </h2>
              <small>
                Nguồn: Viện Ngôn ngữ Quốc gia Hàn Quốc (국립국어원) · Giấy phép{" "}
                {reference.source.license} · Trang {reference.page}/{reference.pages || 1}
              </small>
            </div>
          </div>

          {reference.items.length === 0 ? (
            <p>Không tìm thấy mục từ phù hợp trong KRDICT.</p>
          ) : (
            <div>
              {reference.items.map((item, idx) => (
                <div className="line" key={`${item.hangul}-${idx}`}>
                  <div className="grow">
                    <div className="row" style={{ gap: 8 }}>
                      <strong lang="ko" style={{ fontSize: "1.32rem", color: "var(--foreground)" }}>
                        {item.hangul}
                      </strong>
                      <strong>{item.romanization}</strong>
                      <PhoneticBadge
                        written={item.hangul}
                        pronounced={item.pronounced}
                      />
                      {item.hanja && <span className="sino-pill">{item.hanja}</span>}
                      {item.band && <span className="level-pill">{item.band}</span>}
                      {item.pos && <small>{item.pos}</small>}
                    </div>
                    <p style={{ color: "var(--foreground)", fontWeight: 500, marginTop: 4 }}>
                      {item.meaningVi}
                    </p>
                    {item.defHint && <small>{item.defHint}</small>}
                  </div>
                  <AudioButton text={item.hangul} />
                </div>
              ))}
            </div>
          )}

          {reference.pages > 1 && (
            <div className="between">
              <button
                type="button"
                className="btn outline"
                disabled={reference.page <= 1}
                onClick={() => go(q, level, tag, source, reference.page - 1)}
              >
                Trang trước
              </button>
              <small>
                Trang {reference.page} / {reference.pages}
              </small>
              <button
                type="button"
                className="btn outline"
                disabled={reference.page >= reference.pages}
                onClick={() => go(q, level, tag, source, reference.page + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </section>
      )}

      {items.length === 0 && !reference && (
        <div className="panel empty stack">
          <p>
            Nhập từ khóa tiếng Hàn, phiên âm hoặc nghĩa tiếng Việt để tra hơn{" "}
            <strong>54.600 mục từ</strong> KRDICT Hàn–Việt.
          </p>
        </div>
      )}
    </div>
  );
}
