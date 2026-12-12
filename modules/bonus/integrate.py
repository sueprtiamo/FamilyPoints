from pathlib import Path


MODULE = Path(__file__).resolve().parent
STYLE_ID = 'id="fp-bonus-style"'


def _replace_once(html: str, old: str, new: str) -> str:
    if html.count(old) != 1:
        raise ValueError(f"额外积分模块找不到唯一的接入位置：{old[:65]}")
    return html.replace(old, new, 1)


def apply(html: str) -> str:
    """Integrate the child-first bonus dialog into the assembled FamilyPoints page."""
    if STYLE_ID in html:
        return html

    newline = "\r\n" if "\r\n" in html else "\n"
    old_script = (MODULE.parent.parent / "bonus-points.js").read_text(encoding="utf-8")
    # Keep the canonical map of six ledger IDs and names from the host.
    start = old_script.index("$('bBonus').onclick")
    original = old_script[start:].rstrip().replace("\n", newline)
    script = (MODULE / "bonus.js").read_text(encoding="utf-8").rstrip()
    html = _replace_once(html, original, script.replace("\n", newline))
    html = _replace_once(
        html, "else if(a==='bonus-activity'){chooseBonusChild(Number(b.dataset.bonus));return}",
        "else if(a==='bonus-child'){selectBonusChild(i);return}\n"
        " else if(a==='bonus-edit'){editBonus(k,i,j,b.dataset.mode,b.dataset.penalty==='true');return}",
    )
    html = _replace_once(
        html, "else if(a==='submit-bonus'){submitBonus(Number(b.dataset.bonus),k);return}",
        "else if(a==='submit-bonus'){submitBonus(Number(b.dataset.bonus),i,b.dataset.day);return}",
    )
    css = (MODULE / "bonus.css").read_text(encoding="utf-8")
    return _replace_once(html, "</head>", f"<style {STYLE_ID}>\n{css}</style>\n</head>")
