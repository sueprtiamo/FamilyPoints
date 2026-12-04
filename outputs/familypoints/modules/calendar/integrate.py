"""Enhance the calendar in the assembled FamilyPoints page."""

from pathlib import Path


HERE = Path(__file__).resolve().parent
MARKER = '<style id="fp-calendar-style">'


def apply(html: str) -> str:
    if MARKER in html:
        return html

    def change(old: str, new: str) -> None:
        nonlocal html
        if html.count(old) != 1:
            raise ValueError(f"Expected one FamilyPoints calendar anchor: {old[:72]!r}")
        html = html.replace(old, new, 1)

    css = (HERE / "calendar.css").read_text(encoding="utf-8")
    js = (HERE / "calendar.js").read_text(encoding="utf-8")
    change("</head>", f"{MARKER}\n{css}</style>\n</head>")
    change("var lastYM='';", js + "\nvar lastYM='';")
    change(
        " <small>今天 '+doneN(k,T)+'/'+k.tasks.length+'</small>'",
        " '+fpCalendarSummary(k, i, T)",
    )
    start = "   var o=0,w=0;kk.e.forEach("
    end = "'</em></span>'});"
    if html.count(start) != 1 or html.count(end) != 1:
        raise ValueError("Cannot locate the original calendar day cell")
    first = html.index(start)
    last = html.index(end, first) + len(end)
    html = html[:first] + "   h+=fpCalendarCell(kk,i,k2)});" + html[last:]
    change(
        """<div class="strip" id="strip">""",
        """<div class="strip" id="strip" role="region" tabindex="0" aria-label="整月打卡日历，可左右滚动">""",
    )
    change(
        "var d=td.dataset.d,k=S.kids[+td.dataset.k];",
        "fpCalendarOpen(td.dataset.d, S.kids[+td.dataset.k]);\n};\n"
        "function fpCalendarOpen(d,k){",
    )
    # The review queue and the calendar must show the same submitted score after a task edit.
    change("esc(t.t)+'</label><span>+'+t.p+'分 '", "esc((x || t).t)+'</label><span>+'+(x || t).p+'分 '")
    return html
