"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Mic, Play, Square, X } from "lucide-react";
import { toast } from "sonner";
import { api, notify } from "@/lib/client";
import { AudioButton } from "@/features/lesson/audio";
import { PhoneticBadge } from "@/components/common";
import { analyzePronunciation } from "@/lib/korean/phonology";

type SpeakSentence = {
  id: string;
  hangul: string;
  pronunciation: string;
  romanization: string;
  translationVi: string;
  lessonTitle: string;
};

export function SpeakingStudio({ items }: { items: SpeakSentence[] }) {
  const [idx, setIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [matchResult, setMatchResult] = useState<null | boolean>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<{ stop(): void } | null>(null);

  const cur = items[idx];

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
      recognitionRef.current?.stop();
    };
  }, [audioUrl]);

  async function startRec() {
    setTranscript("");
    setMatchResult(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);

      // Optional browser Web Speech Recognition (ko-KR) for instant transcript comparison
      const w = window as unknown as {
        SpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
          start(): void;
          stop(): void;
        };
        webkitSpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
          start(): void;
          stop(): void;
        };
      };
      const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (SR && cur) {
        const sr = new SR();
        sr.lang = "ko-KR";
        sr.interimResults = false;
        sr.onresult = (e) => {
          const heard = e.results?.[0]?.[0]?.transcript?.trim() ?? "";
          setTranscript(heard);
          const cleanTarget = cur.hangul.replace(/[^\uAC00-\uD7A3]/g, "");
          const cleanHeard = heard.replace(/[^\uAC00-\uD7A3]/g, "");
          const ok =
            cleanHeard.length > 0 &&
            (cleanHeard === cleanTarget ||
              cleanTarget.includes(cleanHeard) ||
              cleanHeard.includes(cleanTarget));
          setMatchResult(ok);
        };
        sr.start();
        recognitionRef.current = sr;
      }
    } catch {
      toast.error("Không mở được micro. Bạn vẫn có thể nghe mẫu và tự đối chiếu.");
    }
  }

  function stopRec() {
    setRecording(false);
    recorderRef.current?.stop();
    recognitionRef.current?.stop();
  }

  async function saveFeedback(ok: boolean) {
    if (!cur) return;
    const analysis = analyzePronunciation(cur.hangul);
    try {
      await api("me/pronunciation", {
        requestId: crypto.randomUUID(),
        hangul: cur.hangul.slice(0, 60),
        pronunciation: cur.pronunciation.slice(0, 60),
        romanization: cur.romanization.slice(0, 100),
        sentence: cur.hangul,
        sentencePronunciation: cur.pronunciation,
        translationVi: cur.translationVi,
        ok,
        soundMiss: !ok,
        batchimMiss: !ok && analysis.changed,
        ruleTags: analysis.rules.map((r) => r.code),
      });
      toast.success(
        ok
          ? "Đã ghi nhận lượt đọc tốt!"
          : "Đã lưu vào Sổ tay → Cần sửa phát âm để ôn lại.",
      );
      setIdx((i) => (i + 1) % items.length);
      setTranscript("");
      setMatchResult(null);
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
    } catch (e) {
      notify(e);
    }
  }

  if (!cur) return null;
  const analysis = analyzePronunciation(cur.hangul);

  return (
    <section className="panel stack">
      <div className="between">
        <div>
          <h2>Luyện nói & Tự ghi âm đối chiếu</h2>
          <small>
            Bản ghi micro chỉ lưu tạm trong trình duyệt, tự xóa khi chuyển câu.
          </small>
        </div>
        <span className="chip">
          Câu {idx + 1} / {items.length}
        </span>
      </div>

      <div className="panel stack" style={{ background: "var(--paper)" }}>
        <small>{cur.lessonTitle}</small>
        <div lang="ko" style={{ fontSize: "1.65rem", fontWeight: 700 }}>
          {cur.hangul}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <PhoneticBadge written={cur.hangul} pronounced={cur.pronunciation} />
          <small>{cur.romanization}</small>
        </div>
        <p style={{ color: "var(--foreground)" }}>{cur.translationVi}</p>

        {analysis.rules.length > 0 && (
          <div style={{ fontSize: "0.86rem" }}>
            <strong>Lưu ý biến âm khi đọc:</strong>{" "}
            {analysis.rules.map((r) => `${r.from} → [${r.to}] (${r.nameKo})`).join(" · ")}
          </div>
        )}

        <div className="row">
          <AudioButton text={cur.hangul} label="Nghe mẫu chuẩn" />
          {recording ? (
            <button type="button" className="btn warn" onClick={stopRec}>
              <Square size={17} /> Dừng ghi âm
            </button>
          ) : (
            <button type="button" className="btn" onClick={startRec}>
              <Mic size={17} /> Ghi âm giọng bạn
            </button>
          )}
          {audioUrl && (
            <button
              type="button"
              className="btn outline"
              onClick={() => new Audio(audioUrl).play()}
            >
              <Play size={17} /> Nghe lại giọng mình
            </button>
          )}
        </div>

        {transcript && (
          <div className={matchResult ? "good" : "bad"}>
            <strong>Trình duyệt nghe được (ko-KR):</strong>{" "}
            <span lang="ko">{transcript}</span>
          </div>
        )}

        <div className="row" style={{ paddingTop: 8, borderTop: "1px solid var(--border)" }}>
          <button type="button" className="btn alt" onClick={() => saveFeedback(true)}>
            <Check size={17} /> Đọc trôi chảy · Câu tiếp
          </button>
          <button type="button" className="btn outline" onClick={() => saveFeedback(false)}>
            <X size={17} /> Còn vấp / Cần sửa lại
          </button>
        </div>
      </div>
    </section>
  );
}
