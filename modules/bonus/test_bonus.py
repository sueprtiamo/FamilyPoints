import subprocess
import unittest
from pathlib import Path

from integrate import apply


MODULE = Path(__file__).resolve().parent


class BonusTests(unittest.TestCase):
    def test_homepage_flow(self):
        source = (MODULE.parent.parent / "index.html").read_text(encoding="utf-8")
        page = apply(source)
        self.assertEqual(page, apply(page))
        subprocess.run(
            ["node", str(MODULE / "test_flow.cjs")],
            input=page.encode("utf-8"),
            check=True,
        )


if __name__ == "__main__":
    unittest.main()
