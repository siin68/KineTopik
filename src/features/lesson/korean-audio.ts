import audioManifest from "../../../content/korean-audio.json";

const availableClips = new Set<number>(audioManifest as number[]);

export function koreanClipId(text: string): number {
  let key = 2166136261;
  for (const ch of text.trim().normalize("NFC")) {
    key = Math.imul(key ^ ch.codePointAt(0)!, 16777619) >>> 0;
  }
  return key;
}

export function koreanClipUrl(text: string): string | null {
  const id = koreanClipId(text);
  return availableClips.has(id) ? `/audio/ko-v1/${id}.mp3` : null;
}

let activeAudio: HTMLAudioElement | null = null;
let activeTimer: number | null = null;

export function stopKorean() {
  if (activeTimer !== null) {
    window.clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors in restricted sandboxes
    }
  }
}

export function koreanVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith("ko"));
}

export function playKorean({
  text,
  src,
  speed = 0.9,
  voice = "",
  onStarted,
  onFinish,
  onError,
}: {
  text: string;
  src?: string | null;
  speed?: number;
  voice?: string;
  onStarted?: () => void;
  onFinish?: () => void;
  onError?: (msg: string) => void;
}) {
  stopKorean();
  const clean = text.trim();
  if (!clean) {
    onFinish?.();
    return;
  }

  const playUrl = (url: string, fallbackToSpeech: boolean) => {
    const audio = new Audio(url);
    audio.playbackRate = Math.max(0.65, Math.min(1.3, speed));
    activeAudio = audio;
    let started = false;
    audio.onplay = () => {
      if (!started) {
        started = true;
        onStarted?.();
      }
    };
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      onFinish?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      if (fallbackToSpeech) speakBrowser(clean, speed, voice);
      else {
        onFinish?.();
        onError?.("Không phát được âm thanh tiếng Hàn.");
      }
    };
    audio.play().catch(() => {
      if (activeAudio === audio) activeAudio = null;
      if (fallbackToSpeech) speakBrowser(clean, speed, voice);
      else {
        onFinish?.();
        onError?.("Trình duyệt chặn phát âm thanh.");
      }
    });
  };

  const speakBrowser = (
    phrase: string,
    rate: number,
    preferredVoice: string,
    fallbackUrl?: string | null,
  ) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (fallbackUrl) {
        playUrl(fallbackUrl, false);
        return;
      }
      onFinish?.();
      onError?.("Thiết bị chưa có bộ đọc tiếng Hàn.");
      return;
    }
    const u = new SpeechSynthesisUtterance(phrase);
    u.lang = "ko-KR";
    u.rate = Math.max(0.65, Math.min(1.25, rate));
    const list = koreanVoices();
    const chosen =
      (preferredVoice && list.find((v) => v.name === preferredVoice)) || list[0];
    if (chosen) u.voice = chosen;
    let started = false;
    activeTimer = window.setTimeout(() => {
      if (!started) {
        window.speechSynthesis.cancel();
        if (fallbackUrl) playUrl(fallbackUrl, false);
        else {
          onFinish?.();
          onError?.("Giọng đọc hệ thống không phản hồi.");
        }
      }
    }, 3000);
    u.onstart = () => {
      started = true;
      if (activeTimer !== null) {
        window.clearTimeout(activeTimer);
        activeTimer = null;
      }
      onStarted?.();
    };
    u.onend = () => {
      if (activeTimer !== null) {
        window.clearTimeout(activeTimer);
        activeTimer = null;
      }
      onFinish?.();
    };
    u.onerror = () => {
      if (activeTimer !== null) {
        window.clearTimeout(activeTimer);
        activeTimer = null;
      }
      if (fallbackUrl) playUrl(fallbackUrl, false);
      else {
        onFinish?.();
        onError?.("Không phát được giọng đọc tiếng Hàn.");
      }
    };
    window.speechSynthesis.speak(u);
  };

  const bundled = koreanClipUrl(clean);
  if (src) {
    playUrl(src, true);
  } else if (voice) {
    speakBrowser(clean, speed, voice, bundled);
  } else if (bundled) {
    playUrl(bundled, true);
  } else {
    speakBrowser(clean, speed, "", null);
  }
}
