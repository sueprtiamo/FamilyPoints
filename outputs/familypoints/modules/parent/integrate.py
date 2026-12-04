"""Embed the child review queue and daily task editor in the built homepage."""

from pathlib import Path


HERE = Path(__file__).resolve().parent
MARKER = '<style id="fp-parent-style">'


def apply(html: str) -> str:
    if MARKER in html:
        return html

    def change(old: str, new: str) -> None:
        nonlocal html
        if html.count(old) != 1:
            raise ValueError(f"Expected one FamilyPoints parent anchor: {old[:70]!r}")
        html = html.replace(old, new, 1)

    css = (HERE / "parent.css").read_text(encoding="utf-8")
    js = (HERE / "parent.js").read_text(encoding="utf-8")
    change("</head>", f"{MARKER}\n{css}</style>\n</head>")
    change("function childSettings(i) {", js + "\nfunction childSettings(i) {")
    change("gate('家长设置',settings)", "gate('家长设置',fpParentOpen)")
    change("[String(i), kid.name]", "[String(i), fpParentTab(kid)]")
    change(".textContent=kid.name;save();render()", ".textContent=fpParentTab(kid);save();render()")

    start = html.index("  const reviews = kid.e.map(")
    end = html.index("  return '<div class=\"rv parent-profile\"", start)
    change(html[start:end], "")
    change("return '<div class=\"rv parent-profile\">", "return fpParentReviews(kid, i) + '<div class=\"rv parent-profile\">")
    change("    '<h4>待审核</h4>' + (reviews || '<p>暂无待审核任务</p>') +\n", "")
    change("'<h4>每日任务</h4>' + tasks + '<div class=\"rv\">", "'<h4>每日任务</h4>' + fpParentTasks(kid, i) + '<div class=\"rv fp-parent-add\">")
    change(" if(a==='ok'||a==='no')k.e[j].s=a;", """ if(a==='fp-parent-edit'){fpParentEdit(k,i,j);return}
 if(a==='fp-parent-back'){fpParentReturn(i,j);return}
 if(a==='ok'||a==='no'){
   if(!k || !k.e[j] || k.e[j].s!=='wait')return;
   k.e[j].s=a;
 }""")
    return html
