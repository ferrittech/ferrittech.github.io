import json
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import build_site


class BuildHelpersTest(unittest.TestCase):
    def test_slugify_is_url_safe(self):
        self.assertEqual(build_site.slugify("iPod 5G-7G Shell V5"), "ipod-5g-7g-shell-v5")

    def test_frontmatter_parses_and_preserves_body(self):
        metadata, body = build_site.parse_frontmatter("---\ntitle: Test\nexclude: true\n---\n# Body\n")
        self.assertEqual(metadata["title"], "Test")
        self.assertIs(metadata["exclude"], True)
        self.assertIn("# Body", body)

    def test_relative_image_and_link_urls(self):
        repo = {"owner": "ferrittech", "name": "demo", "branch": "main"}
        self.assertEqual(
            build_site.resolve_repo_url("images/part photo.jpg", repo, "README.md", image=True),
            "https://raw.githubusercontent.com/ferrittech/demo/main/images/part%20photo.jpg",
        )
        self.assertEqual(
            build_site.resolve_repo_url("files/model.stl", repo, "README.md", image=False),
            "https://github.com/ferrittech/demo/blob/main/files/model.stl",
        )

    def test_sitemap_is_valid_xml_and_has_project_urls(self):
        xml = build_site.build_sitemap([{"url": "/projects/demo/", "pushed_at": "2026-12-30T00:00:00Z"}])
        root = ET.fromstring(xml)
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [node.text for node in root.findall("s:url/s:loc", ns)]
        self.assertIn("https://ferrittech.github.io/", locs)
        self.assertIn("https://ferrittech.github.io/projects/demo/", locs)


class EndToEndBuildTest(unittest.TestCase):
    def test_fixture_build_generates_pages_cards_downloads_and_sitemap(self):
        with tempfile.TemporaryDirectory() as temporary:
            temp = Path(temporary)
            fixtures = temp / "fixtures"
            first = fixtures / "iPod_5G-7G_Shell"
            second = fixtures / "new-project"
            (first / "images").mkdir(parents=True)
            (first / "files").mkdir()
            second.mkdir(parents=True)
            (first / "README.md").write_text(
                "---\ntitle: iPod Shell V5\ndescription: A custom iPod shell.\ncover: images/main.jpg\n---\n"
                "# iPod Shell V5\n\nA test description.\n\n![Shell](images/main.jpg)\n\n"
                "## Downloads\n\n[STL](files/shell.stl)\n\n<script>alert('bad')</script>\n",
                encoding="utf-8",
            )
            (first / "images" / "main.jpg").write_bytes(b"image fixture")
            (first / "images" / "detail.jpg").write_bytes(b"detail image fixture")
            (first / "files" / "shell.stl").write_bytes(b"model fixture")
            (second / "README.md").write_text("# New Project\n\nAnother project description.\n", encoding="utf-8")
            output = temp / "dist"
            subprocess.run(
                [sys.executable, str(ROOT / "scripts" / "build_site.py"), "--source", str(ROOT),
                 "--output", str(output), "--fixture-dir", str(fixtures)],
                check=True, capture_output=True, text=True,
            )
            projects = json.loads((output / "projects.json").read_text(encoding="utf-8"))
            self.assertEqual(len(projects), 2)
            self.assertEqual(projects[0]["repo"], "iPod_5G-7G_Shell")
            page = (output / "projects" / "ipod-5g-7g-shell" / "index.html").read_text(encoding="utf-8")
            self.assertIn("<title>iPod Shell V5 | Ferrit Tech</title>", page)
            self.assertIn("raw.githubusercontent.com/ferrittech/iPod_5G-7G_Shell/main/images/main.jpg", page)
            self.assertIn("raw.githubusercontent.com/ferrittech/iPod_5G-7G_Shell/main/images/detail.jpg", page)
            self.assertIn("files/shell.stl", page)
            self.assertNotIn("<script>alert('bad')</script>", page)
            homepage = (output / "index.html").read_text(encoding="utf-8")
            self.assertIn('href="/projects/new-project/"', homepage)
            sitemap = ET.parse(output / "sitemap.xml")
            self.assertEqual(len(sitemap.getroot()), 6)
            listing = (output / "projects" / "index.html").read_text(encoding="utf-8")
            for slug in ("ipod-5g-7g-shell", "new-project"):
                url = f"https://ferrittech.github.io/projects/{slug}/"
                self.assertIn(f'href="/projects/{slug}/"', listing)
                self.assertIn(url, (output / "sitemap.xml").read_text())
                self.assertIn(f'rel="canonical" href="{url}"', (output / "projects" / slug / "index.html").read_text())
            self.assertTrue((output / ".nojekyll").exists())
            self.assertEqual((output / "google8ec69d9590e3e424.html").read_bytes(),
                             b"google-site-verification: google8ec69d9590e3e424.html")


if __name__ == "__main__":
    unittest.main()
