"""Behavioral tests for the offline comparison UI using synthetic, non-specimen art.

Private Phase98 images are never needed by CI. The fixture preserves the actual
selection topology so tests exercise the real HTML rather than a second UI.
"""
import base64
import copy
import hashlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from PIL import Image
from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent


def fixture_payload():
    species = [
        dict(id="sharp-diving-beetle", name="シャープゲンゴロウモドキ", scientific="Dytiscus sharpi", rooms=3),
        dict(id="amami-rabbit", name="アマミノクロウサギ", scientific="Pentalagus furnessi", rooms=3),
        dict(id="japanese-ptarmigan", name="ライチョウ", scientific="Lagopus muta japonica", rooms=3),
        dict(id="giant-salamander", name="オオサンショウウオ", scientific="Andrias japonicus", rooms=1),
    ]
    rooms = [
        ("sharp-diving-beetle/head", "頭部", 94, "revision-candidate-independent-review-pending", ["original", "antenna", "eye", "pronotum", "old-original", "posterior-93", "posterior-94"]),
        ("sharp-diving-beetle/swim", "遊泳脚", 95, "revision-required", ["original", "joint", "setae", "tarsus"]),
        ("sharp-diving-beetle/elytra", "上翅", 96, "revision-required", ["original", "seam", "margin", "surface"]),
        ("amami-rabbit/head", "頭部・耳・眼", 92, "initial-review-only", ["original", "ear", "eye", "muzzle"]),
        ("amami-rabbit/paw", "前脚・爪", 78, "initial-review-only", ["original"]),
        ("amami-rabbit/fur", "体毛", 78, "initial-review-only", ["original"]),
        ("japanese-ptarmigan/feet", "足・趾", 78, "revision-required", ["original"]),
        ("japanese-ptarmigan/head", "頭部・くちばし", 78, "revision-required", ["original"]),
        ("japanese-ptarmigan/plumage", "羽毛", 78, "initial-review-only", ["original"]),
        ("giant-salamander/head", "頭部・口・眼", 78, "initial-review-only", ["original"]),
    ]
    assets = []
    counter = 0
    for room_id, room_title, phase, status, views in rooms:
        originals = {}
        for name in ("original", "old-original"):
            if name not in views:
                continue
            counter += 1
            image = Image.new("RGB", (80, 60), (30 + counter * 9, 60 + counter * 5, 90 + counter * 3))
            # A small asymmetric mark distinguishes sides and crop provenance.
            for x in range(8, 18):
                for y in range(8, 18):
                    image.putpixel((x, y), (counter, 30, 240))
            originals[name] = image
        by_view = {}
        for index, view_id in enumerate(views):
            is_original = view_id in ("original", "old-original")
            parent_id = "old-original" if view_id == "posterior-93" else "original"
            box = None if is_original else [index + 1, index + 2, 24, 18]
            image = originals[view_id] if is_original else originals[parent_id].crop((box[0], box[1], box[0] + box[2], box[1] + box[3]))
            buf = io.BytesIO()
            image.save(buf, format="PNG")
            raw = buf.getvalue()
            historical = view_id in ("old-original", "posterior-93")
            asset = dict(
                id=room_id + "/" + view_id, speciesId=room_id.split("/")[0], roomId=room_id,
                roomTitle=room_title, viewId=view_id, label="原画" if is_original else view_id,
                question="合成画像による操作試験。生物の形態資料ではありません。",
                kind="独立生成原画" if is_original else "原画の切り出し",
                file=room_id.replace("/", "-") + "-" + view_id + ".png", pixels=list(image.size),
                sha256=hashlib.sha256(raw).hexdigest(), data="data:image/png;base64," + base64.b64encode(raw).decode(),
                origin="gpt-images", upscaled=False, status="revision-required" if historical else status,
                historical=historical, phase=93 if historical else phase,
                review=dict(observations="テスト用の確認事項。", pending=["形の照合", "比率の照合"]),
                sources=[dict(label="テスト用参照先", url="https://example.org/reference")],
                sourceInputSha256=hashlib.sha256(room_id.encode()).hexdigest(),
                cropBox=box, parentOriginal=None,
            )
            by_view[view_id] = asset
            assets.append(asset)
        for view_id, asset in by_view.items():
            if asset["cropBox"] is not None:
                parent = by_view["old-original" if view_id == "posterior-93" else "original"]
                asset["parentOriginal"] = {key: parent[key] for key in ("id", "sha256", "pixels")}
    pairs = [
        ("body-cover", "毛と羽", "amami-rabbit/fur/original", "japanese-ptarmigan/plumage/original"),
        ("feet-claws", "足と爪", "amami-rabbit/paw/original", "japanese-ptarmigan/feet/original"),
        ("eyes-head", "眼と頭", "amami-rabbit/head/eye", "giant-salamander/head/original"),
        ("mouth-beak", "口とくちばし", "giant-salamander/head/original", "japanese-ptarmigan/head/original"),
        ("leg-joints", "脚と関節", "amami-rabbit/paw/original", "sharp-diving-beetle/swim/original"),
    ]
    return dict(
        schema=3, phase=99, mode="draft-not-for-sale", releaseAllowed=False,
        source=dict(phase=98, sha256="a" * 64, bytes=48825662),
        scienceReview="pending", rightsReview="pending", publicationReview="pending",
        species=species, assets=assets,
        themes=[dict(id=i, title=t, left=l, right=r, question="描かれた輪郭を資料と照合する。", limit="実寸大・共通縮尺ではありません。") for i, t, l, r in pairs],
    )


def write_fixture(path, payload):
    template = (HERE / "phase99-lab.html").read_text(encoding="utf-8")
    if template.count("__LAB_DATA__") != 1:
        raise AssertionError("expected one payload placeholder")
    path.write_text(template.replace("__LAB_DATA__", json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")), encoding="utf-8")


class Phase99BrowserTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        options = dict(headless=True, args=["--no-sandbox"])
        try:
            cls.browser = cls.playwright.chromium.launch(**options)
        except Exception:
            cls.playwright.stop()
            raise

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.payload = fixture_payload()
        self.assets = {a["id"]: a for a in self.payload["assets"]}
        self.path = self.root / "lab.html"
        write_fixture(self.path, self.payload)
        self.before = self.path.read_bytes()
        self.context = self.browser.new_context(offline=True, accept_downloads=True, viewport={"width": 1440, "height": 1100})
        self.page = self.context.new_page()
        self.page.set_default_timeout(6000)
        self.errors = []
        self.requests = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("request", lambda req: self.requests.append(req.url) if req.url.startswith(("http:", "https:")) else None)
        self.page.goto(self.path.as_uri())
        expect(self.page.locator("#left-image")).to_have_js_property("complete", True)

    def tearDown(self):
        try:
            self.assertEqual(self.errors, [], "browser errors")
            self.assertEqual(self.requests, [], "unexpected external network requests")
            self.assertEqual(self.path.read_bytes(), self.before, "viewing must not rewrite source HTML")
        finally:
            self.context.close()
            self.temp.cleanup()

    def theme(self, theme_id):
        self.page.locator(f'#themes button[data-theme="{theme_id}"]').click()

    def assert_image(self, side, asset_id):
        asset = self.assets[asset_id]
        image = self.page.locator(f"#{side}-image")
        expect(image).to_have_attribute("src", asset["data"])
        expect(image).to_have_js_property("naturalWidth", asset["pixels"][0])
        expect(image).to_have_js_property("naturalHeight", asset["pixels"][1])

    def select(self, side, asset_id):
        asset = self.assets[asset_id]
        self.page.locator(f"#choose-{side}").click()
        expect(self.page.locator("#picker")).to_be_visible()
        self.page.locator(f'#picker-species button[data-species="{asset["speciesId"]}"]').click()
        self.page.locator(f'#picker-rooms button[data-room="{asset["roomId"]}"]').click()
        self.page.locator(f'#picker-views button[data-asset="{asset_id}"]').click()
        expect(self.page.locator("#picker")).not_to_be_visible()
        self.assert_image(side, asset_id)

    def export(self):
        with self.page.expect_download() as event:
            self.page.locator("#export").click()
        report = json.loads(Path(event.value.path()).read_text(encoding="utf-8"))
        self.assertEqual(report["schema"], 1)
        self.assertEqual(report["artifact"], "inochi-phase99-comparison-notes")
        self.assertEqual(report["datasetSha256"], self.payload["source"]["sha256"])
        self.assertEqual(report["mode"], "draft-not-for-sale")
        self.assertIs(report["releaseAllowed"], False)
        self.assertEqual(report["reviewApproval"], "not-granted")
        return report

    def import_report(self, report, rejected=False):
        # Observe the next completed import, so a previous live-region message
        # cannot satisfy the assertion while File.text() is still pending.
        self.page.evaluate("""() => {
            window.__phase99ImportResult = null;
            const target = document.querySelector('#status');
            const observer = new MutationObserver(() => {
                const text = target.textContent;
                if (/読み込みました|読み込めません/.test(text)) {
                    window.__phase99ImportResult = text;
                    observer.disconnect();
                }
            });
            observer.observe(target, {childList:true, subtree:true, characterData:true});
        }""")
        self.page.locator("#import-file").set_input_files(dict(name="notes.json", mimeType="application/json", buffer=json.dumps(report, ensure_ascii=False).encode()))
        self.page.wait_for_function("() => window.__phase99ImportResult !== null")
        expect(self.page.locator("#status")).to_contain_text("読み込めません" if rejected else "読み込みました")

    def memo_records(self, report):
        return {frozenset(a["id"] for a in p["assets"]): p["memo"] for p in report["pairs"] if p["memo"]}

    def test_independent_zoom_linked_zoom_swap_and_pair_notes(self):
        left = "amami-rabbit/fur/original"
        right = "japanese-ptarmigan/plumage/original"
        self.assert_image("left", left)
        self.assert_image("right", right)
        expect(self.page.locator("#link-zoom")).to_have_attribute("aria-pressed", "false")
        left_width = self.page.locator("#left-image").bounding_box()["width"]
        right_width = self.page.locator("#right-image").bounding_box()["width"]
        self.page.locator('#left-zoom [data-zoom="2"]').click()
        self.assertAlmostEqual(self.page.locator("#left-image").bounding_box()["width"], 2 * left_width, delta=2)
        self.assertAlmostEqual(self.page.locator("#right-image").bounding_box()["width"], right_width, delta=2)
        self.page.locator('#right-zoom [data-zoom="4"]').click()
        memo = "ウサギの体毛とライチョウの羽毛を照合。<script>文字のまま</script>"
        self.page.locator("#pair-memo").fill(memo)
        self.page.locator("#swap").click()
        self.assert_image("left", right)
        self.assert_image("right", left)
        expect(self.page.locator('#left-zoom [data-zoom="4"]')).to_have_attribute("aria-pressed", "true")
        expect(self.page.locator('#right-zoom [data-zoom="2"]')).to_have_attribute("aria-pressed", "true")
        expect(self.page.locator("#pair-memo")).to_have_value(memo)
        self.page.locator("#link-zoom").click()
        self.page.locator('#left-zoom [data-zoom="1"]').click()
        expect(self.page.locator('#right-zoom [data-zoom="1"]')).to_have_attribute("aria-pressed", "true")
        self.page.locator('#right-zoom [data-zoom="2"]').click()
        expect(self.page.locator('#left-zoom [data-zoom="2"]')).to_have_attribute("aria-pressed", "true")
        self.theme("feet-claws")
        expect(self.page.locator("#pair-memo")).to_have_value("")
        self.page.locator("#pair-memo").fill("足の組み合わせのメモ")
        self.theme("body-cover")
        expect(self.page.locator("#pair-memo")).to_have_value(memo)
        report = self.export()
        records = self.memo_records(report)
        self.assertEqual(records[frozenset((left, right))], memo)
        self.assertEqual(len(records), 2)
        self.select("left", "sharp-diving-beetle/head/eye")
        self.assert_image("right", right)
        expect(self.page.locator("#pair-memo")).to_have_value("")

    def test_every_view_provenance_and_historical_status(self):
        right_before = self.page.locator("#right-image").get_attribute("src")
        for asset in self.payload["assets"]:
            with self.subTest(asset=asset["id"]):
                self.select("left", asset["id"])
                self.assertEqual(self.page.locator("#right-image").get_attribute("src"), right_before)
                if asset["historical"]:
                    expect(self.page.locator("#left-status")).to_contain_text("旧案")
                    expect(self.page.locator("#left-status")).to_contain_text("修正待ち")
                elif asset["status"] == "revision-required":
                    expect(self.page.locator("#left-status")).to_contain_text("修正待ち")
        self.select("left", "sharp-diving-beetle/head/posterior-93")
        self.page.locator("#pair-memo").fill("旧案の後縁を照合")
        report = self.export()
        record = next(r for r in report["pairs"] if r["memo"] == "旧案の後縁を照合")
        exported = next(a for a in record["assets"] if a["id"] == "sharp-diving-beetle/head/posterior-93")
        source = self.assets[exported["id"]]
        for key in ("speciesId", "roomId", "viewId", "sha256", "phase", "status", "historical", "origin", "cropBox", "parentOriginal", "sourceInputSha256"):
            self.assertEqual(exported[key], source[key], key)
        self.assertEqual(exported["parentOriginal"]["id"], "sharp-diving-beetle/head/old-original")
        self.assertNotIn("data", exported, "note exports must not duplicate image payloads")

    def test_note_import_roundtrip_conflict_and_atomic_rejection(self):
        self.page.locator("#pair-memo").fill("毛と羽の保存メモ")
        self.theme("eyes-head")
        self.page.locator("#pair-memo").fill("眼と頭の保存メモ")
        saved = self.export()
        self.page.reload()
        self.import_report(saved)
        self.theme("eyes-head")
        expect(self.page.locator("#pair-memo")).to_have_value("眼と頭の保存メモ")
        self.theme("body-cover")
        expect(self.page.locator("#pair-memo")).to_have_value("毛と羽の保存メモ")
        self.page.locator("#pair-memo").fill("現在の画面で追記したメモ")
        self.import_report(saved)
        expect(self.page.locator("#pair-memo")).to_have_value("現在の画面で追記したメモ")
        baseline_report = self.export()
        baseline = self.memo_records(baseline_report)
        self.theme("mouth-beak")
        self.page.locator("#pair-memo").fill("新しい組み合わせのメモ")
        extra = next(p for p in self.export()["pairs"] if p["memo"] == "新しい組み合わせのメモ")
        self.page.reload()
        self.import_report(baseline_report)
        alterations = []
        wrong_dataset = copy.deepcopy(saved)
        wrong_dataset["datasetSha256"] = "b" * 64
        alterations.append(("wrong dataset", wrong_dataset))
        approval = copy.deepcopy(saved)
        approval["releaseAllowed"] = True
        alterations.append(("release approval", approval))
        wrong_asset = copy.deepcopy(saved)
        wrong_asset["pairs"][0]["assets"][0]["sha256"] = "c" * 64
        alterations.append(("wrong asset digest", wrong_asset))
        wrong_status = copy.deepcopy(saved)
        wrong_status["pairs"][0]["assets"][0]["status"] = "approved"
        alterations.append(("wrong review status", wrong_status))
        duplicate = copy.deepcopy(saved)
        duplicate["pairs"].append(copy.deepcopy(duplicate["pairs"][0]))
        alterations.append(("duplicate pair", duplicate))
        for name, bad in alterations:
            with self.subTest(alteration=name):
                # A valid change preceding the invalid record must not partly apply.
                bad["pairs"].insert(0, copy.deepcopy(extra))
                for pair in bad["pairs"]:
                    pair["memo"] = "取り込んではいけないメモ"
                self.import_report(bad, rejected=True)
                self.assertEqual(self.memo_records(self.export()), baseline)

    def test_responsive_controls_keyboard_and_all_revision_fallback(self):
        for width in (320, 390, 768, 1024, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size(dict(width=width, height=1000))
                self.assertTrue(self.page.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1"))
                for selector in ("#choose-left", "#choose-right", "#swap", "#link-zoom", "#export"):
                    rect = self.page.locator(selector).bounding_box()
                    self.assertGreaterEqual(rect["height"], 44, selector)
        self.page.locator("#choose-right").focus()
        self.page.keyboard.press("Enter")
        expect(self.page.locator("#picker")).to_be_visible()
        self.page.keyboard.press("Escape")
        expect(self.page.locator("#picker")).not_to_be_visible()
        expect(self.page.locator("#choose-right")).to_be_focused()
        theme_button = self.page.locator('#themes button[data-theme="mouth-beak"]')
        theme_button.focus()
        expect(theme_button).to_be_focused()
        # Deliver a delayed close notification after the next control receives
        # focus. It must not redirect the keyboard action to the old opener.
        self.page.locator("#picker").evaluate("(dialog) => dialog.dispatchEvent(new Event('close'))")
        expect(theme_button).to_be_focused()
        self.page.keyboard.press("Enter")
        self.assert_image("left", "giant-salamander/head/original")
        self.assert_image("right", "japanese-ptarmigan/head/original")
        variant = copy.deepcopy(self.payload)
        for asset in variant["assets"]:
            if asset["speciesId"] == "japanese-ptarmigan":
                asset["status"] = "revision-required"
        variant_path = self.root / "all-revision.html"
        write_fixture(variant_path, variant)
        self.page.goto(variant_path.as_uri())
        self.page.locator("#choose-right").click()
        self.page.locator('#picker-species button[data-species="japanese-ptarmigan"]').click()
        self.assertGreater(self.page.locator("#picker-views button[data-asset]").count(), 0)
        self.page.locator("#picker-views button[data-asset]").first.click()
        expect(self.page.locator("#right-status")).to_contain_text("修正待ち")


if __name__ == "__main__":
    unittest.main()
