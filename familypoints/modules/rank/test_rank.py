"""Run with python -B modules/rank/test_rank.py from the deploy source."""

from pathlib import Path
import subprocess
import unittest

from integrate import apply


HERE = Path(__file__).resolve().parent


class RankTest(unittest.TestCase):
    def test_home_page(self):
        html = (HERE.parents[1] / "index.html").read_text(encoding="utf-8")
        page = apply(html)
        self.assertEqual(apply(page), page)
        self.assertEqual(page.count("/* fp-rank-dialog */"), 1)
        self.assertEqual(page.count('<style id="fp-rank-style">'), 1)
        subprocess.run(
            ["node", str(HERE / "test_rank.cjs")],
            input=page.encode("utf-8"),
            check=True,
        )

    def test_missing_handler(self):
        with self.assertRaises(ValueError):
            apply("<html><head></head><body></body></html>")


if __name__ == "__main__":
    unittest.main()
