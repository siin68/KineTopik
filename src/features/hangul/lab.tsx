"use client";
import { useRef, useState } from "react";
import { Eraser, Play, Sparkles } from "lucide-react";
import {
  CHOSEONG,
  JAMO_LIST,
  JONGSEONG,
  JUNGSEONG,
  composeSyllable,
  type JamoInfo,
} from "@/lib/korean/hangul";
import { analyzePronunciation } from "@/lib/korean/phonology";
import { AudioButton } from "@/features/lesson/audio";
import { SINO_KOREAN_ROOTS } from "@/lib/korean/sino";

const CATEGORIES = [
  ["consonant-basic", "14 Phụ âm cơ bản"],
  ["consonant-tense", "5 Phụ âm căng (쌍자음)"],
  ["vowel-basic", "10 Nguyên âm cơ bản"],
  ["vowel-compound", "11 Nguyên âm ghép"],
] as const;

export function HangulStrokePad({ jamo }: { jamo: JamoInfo }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [step, setStep] = useState(jamo.strokes.length);

  function clear() {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx?.clearRect(0, 0, c.width, c.height);
  }

  function animateStrokes() {
    setStep(0);
    let cur = 0;
    const id = window.setInterval(() => {
      cur++;
      setStep(cur);
      if (cur >= jamo.strokes.length) window.clearInterval(id);
    }, 520);
  }

  function pointerCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  }

  return (
    <div className="stack" style={{ alignItems: "center" }}>
      <div className="hangul-pad" style={{ position: "relative" }}>
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
          }}
        >
          {jamo.strokes.slice(0, step).map((pts, idx) => {
            const d = pts
              .map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`)
              .join(" ");
            return (
              <g key={idx}>
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(30, 78, 140, 0.24)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx={pts[0][0]} cy={pts[0][1]} r="5" fill="#c4372b" />
                <text
                  x={pts[0][0]}
                  y={pts[0][1] + 2}
                  textAnchor="middle"
                  fontSize="6"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <canvas
          ref={canvasRef}
          width={280}
          height={280}
          aria-label={`Ô tập viết nét chữ ${jamo.symbol}`}
          style={{ position: "relative", width: "100%", height: "100%" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            const ctx = e.currentTarget.getContext("2d");
            if (!ctx) return;
            const { x, y } = pointerCoords(e);
            ctx.strokeStyle = "#1e4e8c";
            ctx.lineWidth = 10;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(x, y);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const ctx = e.currentTarget.getContext("2d");
            if (!ctx) return;
            const { x, y } = pointerCoords(e);
            ctx.lineTo(x, y);
            ctx.stroke();
          }}
          onPointerUp={() => {
            drawing.current = false;
          }}
        />
      </div>
      <div className="row">
        <button type="button" className="btn alt" onClick={animateStrokes}>
          <Play size={16} /> Xem thứ tự nét ({jamo.strokeCount} nét)
        </button>
        <button type="button" className="btn outline" onClick={clear}>
          <Eraser size={16} /> Xóa nét viết
        </button>
      </div>
    </div>
  );
}

export function HangulLab() {
  const [selected, setSelected] = useState<JamoInfo>(JAMO_LIST[0]);
  const [cho, setCho] = useState<string>("ㅎ");
  const [jung, setJung] = useState<string>("ㅏ");
  const [jong, setJong] = useState<string>("ㄴ");
  const [phonInput, setPhonInput] = useState("한국어 감사합니다 학교 같이 연락해요");

  const assembled = composeSyllable(cho, jung, jong) ?? "한";
  const assembledInfo = analyzePronunciation(assembled);
  const livePhon = analyzePronunciation(phonInput);

  return (
    <div className="stack">
      {/* 1. Interactive 40 Jamo Explorer + Stroke Order Canvas */}
      <section className="panel stack">
        <div className="between">
          <div>
            <h2>Bảng 40 ký tự Hangul & Thứ tự nét chuẩn</h2>
            <small>
              Chọn bất kỳ phụ âm hoặc nguyên âm nào để nghe âm chuẩn, xem mẹo
              khẩu hình theo nguyên lý Huấn Dân Chính Âm và tập tô nét.
            </small>
          </div>
          <span className="chip">40 Jamo</span>
        </div>

        <div className="split">
          <div className="stack">
            {CATEGORIES.map(([cat, title]) => (
              <div key={cat} className="stack" style={{ gap: 8 }}>
                <h3>{title}</h3>
                <div className="rail">
                  {JAMO_LIST.filter((j) => j.category === cat).map((j) => (
                    <button
                      key={j.symbol}
                      type="button"
                      className={selected.symbol === j.symbol ? "active" : ""}
                      onClick={() => setSelected(j)}
                      style={{ minWidth: 52, flexDirection: "column", gap: 2, padding: "8px 10px" }}
                    >
                      <span lang="ko" style={{ fontSize: "1.35rem", fontWeight: 700 }}>
                        {j.symbol}
                      </span>
                      <small style={{ fontSize: "0.7rem" }}>{j.roman}</small>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <aside className="panel stack" style={{ background: "var(--paper)" }}>
            <div className="between">
              <div>
                <div className="hangul" lang="ko">
                  {selected.symbol}
                </div>
                <h3>{selected.nameKo}</h3>
                <small>
                  Phiên âm: <strong>{selected.roman}</strong> · IPA {selected.ipa}
                </small>
              </div>
              <AudioButton text={selected.sampleSyllable} label="Nghe âm" />
            </div>
            <p style={{ color: "var(--foreground)" }}>{selected.mnemonicVi}</p>
            {selected.batchimSound && (
              <div className="phon-badge">
                Khi làm Batchim (phụ âm cuối) đọc theo đại diện: {selected.batchimSound}
              </div>
            )}
            <HangulStrokePad key={selected.symbol} jamo={selected} />
          </aside>
        </div>
      </section>

      {/* 2. Interactive Jamo Syllable Block Composer */}
      <section className="panel stack">
        <h2>Máy ghép khối âm tiết Hangul (초성 + 중성 + 받침)</h2>
        <small>
          Chọn Phụ âm đầu + Nguyên âm + Phụ âm cuối (tùy chọn) để thấy nguyên lý
          ghép khối vuông của chữ Hàn.
        </small>
        <div className="cols">
          <div className="stack">
            <label>
              1. Phụ âm đầu (초성)
              <select value={cho} onChange={(e) => setCho(e.target.value)}>
                {CHOSEONG.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label>
              2. Nguyên âm (중성)
              <select value={jung} onChange={(e) => setJung(e.target.value)}>
                {JUNGSEONG.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              3. Phụ âm cuối · Batchim (받침)
              <select value={jong} onChange={(e) => setJong(e.target.value)}>
                {JONGSEONG.map((b) => (
                  <option key={b || "none"} value={b}>
                    {b ? b : "(Không có Batchim)"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div
            className="panel stack"
            style={{
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              background: "var(--paper)",
            }}
          >
            <div style={{ fontSize: "4.6rem", fontWeight: 700, lineHeight: 1.15 }} lang="ko">
              {assembled}
            </div>
            <div className="row" style={{ justifyContent: "center" }}>
              <strong>{assembledInfo.romanization}</strong>
              {assembledInfo.changed && (
                <span className="phon-badge">
                  Đọc: [{assembledInfo.pronounced}]
                </span>
              )}
            </div>
            <small>
              Cấu tạo: {cho} + {jung}
              {jong ? ` + ${jong}` : ""}
            </small>
            <AudioButton text={assembled} label="Nghe âm tiết này" />
          </div>
        </div>
      </section>

      {/* 3. Live Korean Phonological Rules Analyzer */}
      <section className="panel stack">
        <div className="between">
          <div>
            <h2 className="row">
              <Sparkles size={20} className="primary" /> Máy phân tích Biến âm tiếng Hàn tự động
            </h2>
            <small>
              Nhập bất kỳ từ hoặc câu tiếng Hàn nào để xem cách đọc thực tế [발음]
              và giải thích chi tiết từng quy tắc nối âm, mũi hóa, căng âm, bật hơi hóa.
            </small>
          </div>
        </div>
        <div className="rail">
          {[
            "한국어를 같이 공부해요",
            "감사합니다 반갑습니다",
            "작년에 학교에서 연락했어요",
            "축하합니다 좋아요",
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setPhonInput(sample)}
            >
              {sample}
            </button>
          ))}
        </div>
        <div className="row">
          <input
            type="text"
            className="grow"
            value={phonInput}
            maxLength={200}
            aria-label="Nhập câu tiếng Hàn cần phân tích biến âm"
            onChange={(e) => setPhonInput(e.target.value)}
            placeholder="Nhập tiếng Hàn, ví dụ: 감사합니다, 한국어, 학교…"
          />
          <AudioButton text={phonInput} label="Nghe câu" />
        </div>
        <div
          className="panel stack"
          style={{ background: "var(--paper)", gap: 10 }}
        >
          <div className="row">
            <span className="sub">Cách viết:</span>
            <span lang="ko" style={{ fontSize: "1.35rem", fontWeight: 600 }}>
              {livePhon.written}
            </span>
          </div>
          <div className="row">
            <span className="sub">Phát âm chuẩn:</span>
            <span
              lang="ko"
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                color: livePhon.changed ? "var(--dancheong)" : "var(--jade)",
              }}
            >
              [{livePhon.pronounced}]
            </span>
            <strong>{livePhon.romanization}</strong>
          </div>
          {livePhon.rules.length > 0 ? (
            <ul className="stack" style={{ gap: 8, paddingLeft: 18 }}>
              {livePhon.rules.map((r, i) => (
                <li key={i}>
                  <span className="phon-badge">{r.nameKo}</span>{" "}
                  <strong>{r.nameVi}</strong>: {r.explainVi}
                </li>
              ))}
            </ul>
          ) : (
            <small>Không có biến âm giữa các âm tiết — đọc thẳng theo mặt chữ.</small>
          )}
        </div>
      </section>

      {/* 4. Sino-Korean (Hán-Hàn) Root Bridge */}
      <section className="panel stack">
        <h2>Cầu nối Hán–Hàn · Bí kíp nhớ nhanh 60% từ vựng TOPIK</h2>
        <small>
          Mỗi âm tiết Hán–Hàn tương ứng trực tiếp với một âm Hán–Việt quen thuộc.
          Học 1 gốc mở khóa hàng chục từ vựng TOPIK & Công xưởng.
        </small>
        <div className="cols">
          {SINO_KOREAN_ROOTS.map((root) => (
            <div
              key={root.hangul + root.hanja}
              className="panel stack"
              style={{ padding: 18, gap: 10, background: "var(--paper)" }}
            >
              <div className="between">
                <div className="row" style={{ gap: 8 }}>
                  <span lang="ko" style={{ fontSize: "1.55rem", fontWeight: 700 }}>
                    {root.hangul}
                  </span>
                  <span className="sino-pill">
                    {root.hanja} · {root.sinoVi}
                  </span>
                </div>
                <small>{root.meaningVi}</small>
              </div>
              <div className="rail">
                {root.examples.map((ex) => (
                  <div
                    key={ex.word}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 10,
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      fontSize: "0.86rem",
                    }}
                  >
                    <strong lang="ko">{ex.word}</strong> ({ex.sinoVi}) ·{" "}
                    <span>{ex.meaningVi}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
