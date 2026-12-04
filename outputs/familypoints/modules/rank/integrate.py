"""Embed the FamilyPoints ranking dialog into the built home page."""

from pathlib import Path
import re


HERE = Path(__file__).resolve().parent
STYLE_ID = '<style id="fp-rank-style">'
LEGACY_RANK = re.compile(
    r"^\$\('bRank'\)\.onclick=function\(\)\{var p=[^\r\n]*\r?\n"
    r" var r=S\.kids\.map\([^\r\n]*\r?\n"
    r" modal\('🏆 '[^\r\n]*false\)\};",
    re.MULTILINE,
)


def apply(html: str) -> str:
    if STYLE_ID in html and "/* fp-rank-dialog */" in html:
        return html
    if html.count("</head>") != 1 or len(LEGACY_RANK.findall(html)) != 1:
        raise ValueError("无法唯一定位首页的 head 和原有排行按钮处理函数")
    script = (HERE / "rank.js").read_text(encoding="utf-8").rstrip()
    css = (HERE / "rank.css").read_text(encoding="utf-8").rstrip()
    html = LEGACY_RANK.sub(lambda _: script, html, count=1)
    return html.replace("</head>", f"{STYLE_ID}\n{css}\n</style>\n</head>", 1)
