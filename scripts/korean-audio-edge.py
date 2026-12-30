"""Generate crisp offline Korean MP3 audio clips using Microsoft Edge Neural Korean Voice (ko-KR-SunHiNeural)."""
import asyncio
import json
import unicodedata
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/audio/ko-v1"
VOICE = "ko-KR-SunHiNeural"


def read_json(name):
    return json.loads((ROOT / f"content/{name}.json").read_text(encoding="utf8"))


def clip_id(text: str) -> int:
    key = 2166136261
    for ch in unicodedata.normalize("NFC", text.strip()):
        key = ((key ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return key


def collect_texts(lessons):
    seen = {}
    for lesson in lessons:
        for w in lesson["words"]:
            seen.setdefault(w["hangul"], "word")
        for ex in lesson["examples"]:
            seen.setdefault(ex["text"], "line")
        dialogue = " ".join(e["text"] for e in lesson["examples"][:4])
        seen.setdefault(dialogue, "dialogue")
    for u in read_json("usage"):
        seen.setdefault(u["text"], "line")
    for art in read_json("academic").values():
        seen.setdefault(art["text"], "line")
    for pair_word in [
        "가다", "까다", "공", "콩", "불", "뿔", "풀", "방", "빵", "달", "딸", "탈",
        "자다", "짜다", "차다", "살", "쌀", "사다", "싸다", "커피", "코피", "어디", "오디",
        "벌", "볼", "글", "굴", "그", "구", "쓰다", "서다", "반", "산", "상", "밤", "밥",
        "국", "군", "말", "만", "음악", "엄마", "입니다", "같이", "가지", "좋다", "학교", "하고",
        "연락", "연습", "아", "어", "오", "우", "으", "이", "가", "나", "다", "라", "마", "바", "사", "자", "차", "카", "타", "파", "하",
    ]:
        seen.setdefault(pair_word, "word")
    return seen


async def synth_one(sem, text, dest):
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, VOICE, rate="-6%")
                await comm.save(str(dest))
                if dest.exists() and dest.stat().st_size > 200:
                    return True
            except Exception:
                await asyncio.sleep(0.5 * (attempt + 1))
        return False


async def main():
    lessons = read_json("lessons")
    corpus = collect_texts(lessons)
    OUT.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(8)

    tasks = []
    id_map = []
    for text in corpus:
        cid = clip_id(text)
        dest = OUT / f"{cid}.mp3"
        id_map.append((cid, dest))
        if not (dest.exists() and dest.stat().st_size > 200):
            tasks.append(synth_one(sem, text, dest))

    print(f"Total Korean clips: {len(id_map)}, to generate: {len(tasks)}", flush=True)
    if tasks:
        done = 0
        for fut in asyncio.as_completed(tasks):
            await fut
            done += 1
            if done % 50 == 0 or done == len(tasks):
                print(f"Synthesized {done}/{len(tasks)} Korean MP3 clips...", flush=True)

    ready = sorted({cid for cid, dest in id_map if dest.exists() and dest.stat().st_size > 200})
    (ROOT / "content/korean-audio.json").write_text(json.dumps(ready, indent=2) + "\n", encoding="utf8")
    print(f"Manifest saved with {len(ready)} Korean MP3 clips!", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
