"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import type { UserSettings } from "@/generated/prisma/client";
import { playKorean, stopKorean } from "./korean-audio";

export const MediaSettings = createContext<Partial<UserSettings>>({
  audioRate: 0.9,
  voice: "",
  showRomanization: true,
  showPhonetics: true,
  showSinoVi: true,
  fontSize: 48,
});

export function AudioButton({
  text,
  src,
  label,
  speedOverride,
}: {
  text: string;
  src?: string | null;
  label?: string;
  speedOverride?: number;
}) {
  const prefs = useContext(MediaSettings);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => () => { if (playing) stopKorean(); }, [playing]);

  function toggle() {
    if (playing) {
      stopKorean();
      setPlaying(false);
      return;
    }
    setErr("");
    playKorean({
      text,
      src,
      speed: speedOverride ?? prefs.audioRate ?? 0.9,
      voice: prefs.voice ?? "",
      onStarted: () => setPlaying(true),
      onFinish: () => setPlaying(false),
      onError: (m) => {
        setPlaying(false);
        setErr(m);
      },
    });
  }

  return (
    <span className="audio">
      <button
        type="button"
        className={label ? "btn outline" : "icon"}
        data-playing={playing}
        aria-label={playing ? `Dừng nghe ${text}` : `Nghe phát âm ${text}`}
        onClick={toggle}
      >
        {playing ? <Square size={16} /> : <Volume2 size={18} />}
        {label}
      </button>
      {err && <small className="audio-msg">{err}</small>}
    </span>
  );
}
