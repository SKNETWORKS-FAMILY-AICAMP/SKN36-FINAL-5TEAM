"""나눠 둔 화면 파일을 HTML 한 파일로 합친다. claude.ai처럼 파일 하나만 올릴 수 있는 곳에 쓴다.

    python demo/build_single.py            # demo/goyo_single.html 을 만든다

그림(mini/), 3D 모델(models/), 소리(sounds/)는 합치지 않는다. 합친 파일과 같은 폴더에 함께 두어야 한다.
"""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent


def build():
    html = (HERE / "index.html").read_text(encoding="utf-8")
    read = lambda path: (HERE / path).read_text(encoding="utf-8").rstrip("\n")
    html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">',
                  lambda m: "<style>\n" + read(m[1]).replace("url(../mini/", "url(mini/") + "\n</style>", html)
    return re.sub(r'<script src="(js/[^"]+)"></script>', lambda m: "<script>\n" + read(m[1]) + "\n</script>", html)


if __name__ == "__main__":
    out = HERE / "goyo_single.html"
    out.write_text(build(), encoding="utf-8", newline="\n")
    print(f"만들었어요: {out}")
