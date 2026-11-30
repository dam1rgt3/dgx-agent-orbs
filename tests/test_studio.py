"""Browser smoke tests. Set ORB_BROWSER to use an installed Chromium executable."""
import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

import sys
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build_standalone import build


class StudioSmokeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(executable_path=os.environ.get("ORB_BROWSER"))
        cls.folder = TemporaryDirectory()
        cls.portable = Path(cls.folder.name) / "studio.html"
        build(cls.portable)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.folder.cleanup()

    def setUp(self):
        self.context = self.browser.new_context(offline=True)
        self.addCleanup(self.context.close)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def test_workflow_waits_for_approval(self):
        self.page.goto(self.portable.as_uri())
        self.page.locator("#run").click()
        orb = self.page.locator("#hero-orb")
        expect(orb).to_have_attribute("state", "awaiting-approval", timeout=8000)
        self.page.wait_for_timeout(2000)
        expect(orb).to_have_attribute("state", "awaiting-approval")
        self.page.get_by_role("button", name="Approve campaign").click()
        expect(orb).to_have_attribute("state", "sending")
        expect(orb).to_have_attribute("state", "complete", timeout=4000)

    def test_static_states_and_accessibility(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto((ROOT / "index.html").as_uri())
        orb = self.page.locator("#hero-orb")
        pictures = set()
        for choice in self.page.locator(".state-option").all():
            choice.click()
            image = orb.evaluate("o => o.canvas.toDataURL()")
            self.page.wait_for_timeout(90)
            self.assertEqual(image, orb.evaluate("o => o.canvas.toDataURL()"))
            pictures.add(image)
        self.assertEqual(len(pictures), 7)
        self.page.evaluate("""() => {
          const orb = document.createElement('dgx-orb');
          orb.state = 'complete';
          document.body.prepend(orb);
        }""")
        expect(self.page.get_by_role("img", name="Complete", exact=True)).to_be_visible()


if __name__ == "__main__":
    unittest.main()
