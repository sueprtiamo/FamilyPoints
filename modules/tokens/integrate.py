from pathlib import Path


def apply(html: str) -> str:
    """Inject the Ribbon Relief token sheet; must run before every other style module."""
    css = Path(__file__).with_name("tokens.css").read_text(encoding="utf-8")
    return html.replace("</head>", '<style id="familypoints-tokens">\n' + css + "</style>\n</head>", 1)