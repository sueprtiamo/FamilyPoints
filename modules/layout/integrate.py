from pathlib import Path


def apply(html: str) -> str:
    """Insert the shared layout styles into the assembled homepage."""
    start = '<style id="familypoints-layout">'
    styles = Path(__file__).with_name("layout.css").read_text(encoding="utf-8")
    block = f"{start}\n{styles}</style>"
    if start in html:
        before, _, existing = html.partition(start)
        _, end, after = existing.partition("</style>")
        if not end:
            raise ValueError("Unclosed FamilyPoints layout style element")
        return before + block + after
    if "</head>" not in html:
        raise ValueError("FamilyPoints homepage has no closing head tag")
    return html.replace("</head>", block + "\n</head>", 1)
