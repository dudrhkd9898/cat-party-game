"""고른 소리(wav)를 게임에 넣을 두 묶음으로: public/sfx/tv.flac(TV) · pad.flac(휴대폰에서 만지는 것) + src/sfx-map.js(이름 → [시작, 길이]).
쓰는 법: python3 tools/sfx/pack.py <wav 폴더>   (ffmpeg 필요. 폴더의 wav 를 모두 넣음)
SKIP = 출처를 확인하지 못해 공개 저장소에 올리면 안 되는 것. flac 은 앞뒤 빈틈이 안 생겨 되풀이하는 소리(loop-*)도 이어짐: 앞뒤에 반대쪽 끝을 조금 덧대 둠"""
import sys, os, re, json, subprocess, zlib, numpy as np
from scipy.io import wavfile
SKIP = {"loop-campfire"}
PAD = re.compile(r"^(tap|stretch|dice\d|lever|shake\d|swish\d)$")      # 휴대폰에서 나는 소리
SR, GAP, WRAP = 44100, 0.06, 0.05
src = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); names = sorted(f[:-4] for f in os.listdir(src) if f.endswith(".wav") and f[:-4] not in SKIP)
def load(n):
    sr, a = wavfile.read(os.path.join(src, n + ".wav")); assert sr == SR and a.dtype == np.int16, n; return a if a.ndim == 1 else a.mean(1).astype(np.int16)
def pack(out, L):
    m, parts, at, gap = {}, [], 0, np.zeros(int(GAP * SR), np.int16)
    for n in L:
        a = load(n); w = int(WRAP * SR); body = np.concatenate([a[-w:], a, a[:w]]) if n.startswith("loop-") else a; s = at + (w if n.startswith("loop-") else 0); m[n] = [round(s / SR, 5), round(len(a) / SR, 5)]; parts += [body, gap]; at += len(body) + len(gap)
    raw = np.concatenate(parts).tobytes(); path = os.path.join(here, "public/sfx", out)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-compression_level", "12", path], input=raw, check=True); print(out, len(L), f"{at / SR:.1f}초", os.path.getsize(path) // 1024, "KB"); return m
tv, pad = pack("tv.flac", names), pack("pad.flac", [n for n in names if PAD.match(n)])
ver = "%08x" % zlib.crc32(b"".join(open(os.path.join(here, "public/sfx", f), "rb").read() for f in ("tv.flac", "pad.flac")))
row = lambda m: "{ " + ", ".join(f"{json.dumps(k)}: [{a}, {b}]" for k, (a, b) in m.items()) + " }"
open(os.path.join(here, "src/sfx-map.js"), "w").write(f"// tools/sfx/pack.py 가 만듦(직접 고치지 않음). 이름 → [묶음 안의 시작 초, 길이 초]\nexport const VER = '{ver}';      // 묶음이 바뀌면 브라우저가 옛 파일을 쓰지 않게\nexport const SFX = {{\n  tv: {row(tv)},\n  pad: {row(pad)},\n}};\n")
