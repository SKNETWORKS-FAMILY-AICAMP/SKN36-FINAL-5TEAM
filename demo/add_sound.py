"""녹음한 소리(mp3)를 화면이 읽는 파일로 바꾼다.

    python demo/add_sound.py 녹음.mp3 GOYO_SNOW snow.js    # demo/sounds/snow.js 를 만든다

만든 뒤 js/forest/snow.js의 SNOW_REC에 'snow.js'라고 적으면 뽀드득 소리가 녹음으로 바뀐다.
"""
import base64
import sys
from pathlib import Path


def convert(source, key, name):
    data = Path(source).read_bytes()
    if data[:3] == b"ID3":  # 녹음 정보(제목, 위치 등)는 빼고 소리만 담는다
        size = data[6] << 21 | data[7] << 14 | data[8] << 7 | data[9]
        data = data[10 + size:]
    out = Path(__file__).resolve().parent / "sounds" / name
    out.parent.mkdir(exist_ok=True)
    out.write_text(f'window.{key}="{base64.b64encode(data).decode()}";\n', encoding="utf-8", newline="\n")
    print(f"만들었어요: {out}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    convert(*sys.argv[1:])
