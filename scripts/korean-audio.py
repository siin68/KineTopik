"""Generate offline Korean MP3 audio clips via sherpa-onnx (vits-mimic3-ko_KO-kss_low)."""
import argparse
import json
import unicodedata
from pathlib import Path

import lameenc
import numpy as np
import sherpa_onnx as sherpa

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/audio/ko-v1"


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
    # Common Korean minimal-pair words
    for pair_word in [
        "가다", "까다", "공", "콩", "불", "뿔", "풀", "방", "빵", "달", "딸", "탈",
        "자다", "짜다", "차다", "살", "쌀", "사다", "싸다", "커피", "코피", "어디", "오디",
        "벌", "볼", "글", "굴", "그", "구", "쓰다", "서다", "반", "산", "상", "밤", "밥",
        "국", "군", "말", "만", "음악", "엄마", "입니다", "같이", "가지", "좋다", "학교", "하고",
        "연락", "연습",
    ]:
        seen.setdefault(pair_word, "word")
    return seen


def encode_mp3(samples, sample_rate):
    arr = np.asarray(samples, dtype=np.float32)
    peak = float(np.max(np.abs(arr))) if len(arr) else 0.0
    if not np.isfinite(peak) or peak < 0.01 or len(arr) < int(sample_rate * 0.15):
        raise ValueError("Audio output empty or too short")
    arr = np.pad(arr * (0.8 / peak), (int(sample_rate * 0.04), int(sample_rate * 0.08)))
    enc = lameenc.Encoder()
    enc.set_channels(1)
    enc.set_bit_rate(64)
    enc.set_in_sample_rate(sample_rate)
    enc.set_quality(3)
    return enc.encode((arr * 32767).astype("<i2").tobytes()) + enc.flush()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("model_dir", type=Path)
    parser.add_argument("--replace", action="store_true")
    opt = parser.parse_args()

    lessons = read_json("lessons")
    corpus = collect_texts(lessons)
    OUT.mkdir(parents=True, exist_ok=True)

    d = opt.model_dir
    onnx_files = list(d.glob("*.onnx"))
    if not onnx_files:
        raise FileNotFoundError(f"No .onnx file in {d}")
    vits = sherpa.OfflineTtsVitsModelConfig(
        model=str(onnx_files[0]),
        tokens=str(d / "tokens.txt"),
        data_dir=str(d / "espeak-ng-data"),
    )
    tts = sherpa.OfflineTts(
        sherpa.OfflineTtsConfig(
            model=sherpa.OfflineTtsModelConfig(vits=vits, num_threads=4)
        )
    )

    generated_ids = []
    total = len(corpus)
    for idx, (text, kind) in enumerate(corpus.items(), 1):
        cid = clip_id(text)
        dest = OUT / f"{cid}.mp3"
        if dest.exists() and not opt.replace:
            generated_ids.append(cid)
            continue
        try:
            speed = 0.92 if kind == "word" else 0.96
            out = tts.generate(text, sid=0, speed=speed)
            dest.write_bytes(encode_mp3(out.samples, out.sample_rate))
            generated_ids.append(cid)
            if idx % 40 == 0 or idx == total:
                print(f"[{idx}/{total}] synthesized {kind}: {text[:24]}", flush=True)
        except Exception as err:
            print(f"[WARN] skipped {text[:24]}: {err}", flush=True)

    manifest = ROOT / "content/korean-audio.json"
    manifest.write_text(json.dumps(sorted(set(generated_ids)), indent=2) + "\n", encoding="utf8")
    print(f"Done! Manifest updated with {len(set(generated_ids))} Korean MP3 clips.")


if __name__ == "__main__":
    main()
