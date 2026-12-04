"""Run the built parent UI against in-memory synthetic API responses in Chromium."""

import os
from html import escape
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from integrate import HERE, apply


def main():
    browser = os.environ.get("FP_TEST_CHROME") or next((candidate for candidate in (
        shutil.which("chromium"), shutil.which("google-chrome"),
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ) if candidate and Path(candidate).is_file()), None)
    if not browser:
        raise RuntimeError("Set FP_TEST_CHROME to a Chromium executable")
    page = apply((HERE.parent.parent / "index.html").read_text(encoding="utf-8"))
    assert apply(page) == page
    fixture = (HERE / "test_parent.js").read_text(encoding="utf-8")
    # Keep the actual app, dialog and styles. The later scripts animate the background.
    before, script, scripts = page.partition("<script>")
    app, end, _ = scripts.partition("</script>")
    assert script and end and "boot()" in app
    with tempfile.TemporaryDirectory(dir=HERE, ignore_cleanup_errors=True) as temp:
        case = Path(temp) / "index.html"
        for width, height in [(390, 844), (768, 1024)]:
            content = before + script + fixture + end + script + app + end + (
                f"<script>runParentTest({width})</script></body></html>"
            )
            case.write_text(f'<output id="fp-parent-result"></output><iframe width="{width}" '
                            f'height="{height}" srcdoc="{escape(content, quote=True)}"></iframe>',
                            encoding="utf-8")
            result = subprocess.run([
                browser, "--headless", "--no-first-run", "--disable-gpu", "--disable-extensions",
                "--disable-background-networking", f"--user-data-dir={temp}/profile-{width}",
                f"--window-size={width},{height}", "--virtual-time-budget=1800", "--dump-dom",
                case.as_uri(),
            ], capture_output=True, timeout=35, check=True)
            match = re.search(rb'<output id="fp-parent-result">([^<]*)</output>', result.stdout)
            message = match[1].decode("utf-8") if match else "no test result"
            assert message == "PASS", message
            print(f"Parent UI, viewport {width}x{height}: PASS")


if __name__ == "__main__":
    main()
