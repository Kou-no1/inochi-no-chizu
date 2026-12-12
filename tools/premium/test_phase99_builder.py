"""Behavioral validation of source integrity, crop ancestry and safe output writes."""

import base64
import copy
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest import mock

from PIL import Image

import build_phase99_lab as lab


def png_view(image, ident, box=None):
    stream = io.BytesIO()
    image.save(stream, "PNG")
    raw = stream.getvalue()
    return {
        "id": ident, "label": ident, "question": "資料と描写を照合する。",
        "kind": "原画の切り出し" if box is not None else "独立生成原画",
        "file": ident + ".png", "pixels": list(image.size), "sha256": lab.sha(raw),
        "data": lab.DATA_PREFIX + base64.b64encode(raw).decode(), "box": box,
    }


def fixture():
    # Deliberately synthetic color grids: no biological illustration is created.
    original = Image.new("RGB", (4, 3))
    original.putdata([(x * 43, y * 67, x + y * 4) for y in range(3) for x in range(4)])
    old = Image.new("RGB", (4, 3))
    old.putdata([(x * 31, y * 53, 150 + x + y * 4) for y in range(3) for x in range(4)])
    return {
        "schema": 2, "mode": "draft-not-for-sale", "releaseAllowed": False,
        "species": [{"id": "sharp-diving-beetle", "name": "検証用", "scientific": "Test", "rooms": 1}],
        "rooms": [{
            "id": "sharp-diving-beetle/head", "speciesId": "sharp-diving-beetle",
            "phase": 94, "title": "頭部", "status": "revision-candidate-independent-review-pending",
            "review": {"changed": "修正版の変更記録。", "pending": ["未確認の描写"]},
            "archiveSha256": "a" * 64,
            "sources": [{"label": "資料", "url": "https://example.org/reference"}],
            "views": [png_view(original, "original"),
                      png_view(original.crop((1, 0, 3, 2)), "eye", [1, 0, 2, 2])],
            "comparison": [png_view(old, "old-original"),
                           png_view(old.crop((0, 2, 2, 3)), "posterior-93", [0, 2, 2, 1])],
        }],
    }


class Phase99BuilderTest(unittest.TestCase):
    def test_native_bytes_provenance_and_input_immutability(self):
        payload = fixture()
        before = copy.deepcopy(payload)
        normalized = lab.normalize_payload(payload)
        self.assertEqual(payload, before)
        source_views = payload["rooms"][0]["views"] + payload["rooms"][0]["comparison"]
        for view, asset in zip(source_views, normalized["assets"]):
            self.assertEqual(asset["data"], view["data"])
            self.assertEqual(asset["sha256"], view["sha256"])
            self.assertEqual(asset["pixels"], view["pixels"])
            self.assertEqual(asset["sourceInputSha256"], "a" * 64)
            self.assertFalse(asset["upscaled"])
        self.assertEqual(normalized["validation"]["cropPixelsVerified"], 2)
        eye, old_crop = normalized["assets"][1], normalized["assets"][3]
        self.assertEqual(eye["parentOriginal"]["id"], "sharp-diving-beetle/head/original")
        self.assertEqual(old_crop["parentOriginal"]["id"], "sharp-diving-beetle/head/old-original")
        for old_asset in normalized["assets"][2:]:
            self.assertTrue(old_asset["historical"])
            self.assertEqual(old_asset["status"], "revision-required")
            self.assertEqual(old_asset["phase"], 93)
        self.assertNotIn("source", normalized)  # Synthetic data never claims the pinned artifact.

    def test_crop_must_equal_registered_parent_pixels(self):
        payload = fixture()
        wrong = Image.new("RGB", (2, 2), (200, 100, 10))
        payload["rooms"][0]["views"][1] = png_view(wrong, "eye", [1, 0, 2, 2])
        with self.assertRaisesRegex(ValueError, "crop pixels differ"):
            lab.normalize_payload(payload)

    def test_crop_bounds_and_parent_are_validated(self):
        payload = fixture()
        payload["rooms"][0]["views"][1]["box"] = [3, 0, 2, 2]
        with self.assertRaisesRegex(ValueError, "outside parent bounds"):
            lab.normalize_payload(payload)
        payload = fixture()
        payload["rooms"][0]["comparison"].pop(0)
        with self.assertRaisesRegex(ValueError, "missing crop parent"):
            lab.normalize_payload(payload)

    def test_image_hash_data_url_mode_and_dimensions(self):
        mutations = [
            (lambda v: v.update(sha256="b" * 64), "image digest mismatch"),
            (lambda v: v.update(data="https://example.org/image.png"), "embedded PNG"),
            (lambda v: v.update(pixels=[3, 4]), "PNG format, mode or dimensions mismatch"),
            (lambda v: v.update(pixels=[True, 3]), "invalid image dimensions"),
            (lambda v: v.update(data=lab.DATA_PREFIX + "!bad-base64!"), "invalid image base64"),
        ]
        for mutate, error in mutations:
            with self.subTest(error=error):
                payload = fixture()
                mutate(payload["rooms"][0]["views"][0])
                with self.assertRaisesRegex(ValueError, error):
                    lab.normalize_payload(payload)
        payload = fixture()
        payload["rooms"][0]["views"][0] = png_view(Image.new("L", (4, 3)), "original")
        with self.assertRaisesRegex(ValueError, "PNG format, mode or dimensions mismatch"):
            lab.normalize_payload(payload)

    def test_identity_and_review_gates(self):
        mutations = [
            (lambda p: p.update(releaseAllowed=True), "invalid source review mode"),
            (lambda p: p["rooms"][0].update(status="approved"), "unknown review status"),
            (lambda p: p["rooms"].append(copy.deepcopy(p["rooms"][0])), "duplicate room id"),
            (lambda p: p["species"].append(copy.deepcopy(p["species"][0])), "duplicate species id"),
            (lambda p: p["rooms"][0]["views"].append(copy.deepcopy(p["rooms"][0]["views"][0])), "duplicate view id"),
            (lambda p: p["species"][0].update(rooms=2), "species room count mismatch"),
        ]
        for mutate, error in mutations:
            with self.subTest(error=error):
                payload = fixture()
                mutate(payload)
                with self.assertRaisesRegex(ValueError, error):
                    lab.normalize_payload(payload)

    def test_legacy_reference_unwrap_and_reject_unsafe_url(self):
        payload = fixture()
        source = payload["rooms"][0]["sources"][0]
        source["url"] = {"label": "旧形式の資料名", "url": "https://example.org/reference"}
        normalized = lab.normalize_payload(payload)
        self.assertEqual(normalized["assets"][0]["sources"],
                         [{"label": "資料", "url": "https://example.org/reference"}])
        self.assertEqual(normalized["validation"]["legacySourceUrlsUnwrapped"], 1)
        source["url"] = "javascript:alert(1)"
        with self.assertRaisesRegex(ValueError, "source URL must be HTTPS"):
            lab.normalize_payload(payload)

    def test_source_pin_rejects_changed_file_before_parsing(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "source.html"
            path.write_bytes(b"wrong")
            with self.assertRaisesRegex(ValueError, "source size mismatch"):
                lab.load_source(path)
            with path.open("wb") as output:
                output.truncate(lab.SOURCE_BYTES)
            with self.assertRaisesRegex(ValueError, "source digest mismatch"):
                lab.load_source(path)

    def test_existing_output_and_repository_path_preserved(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "existing.html"
            path.write_text("keep me", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "existing path preserved"):
                lab.build(None, path)
            self.assertEqual(path.read_text(encoding="utf-8"), "keep me")
            link = Path(directory) / "link.html"
            link.symlink_to(Path(directory) / "missing-target.html")
            with self.assertRaisesRegex(ValueError, "existing path preserved"):
                lab.build(None, link)
            self.assertTrue(link.is_symlink())
        target = lab.HERE / "phase99-forbidden-output.html"
        with self.assertRaisesRegex(ValueError, "outside repository"):
            lab.build(None, target)
        self.assertFalse(target.exists())

    def test_render_escapes_payload_and_reports_actual_bytes(self):
        normalized = lab.normalize_payload(fixture())
        normalized["source"] = {"phase": 98, "sha256": lab.SOURCE_SHA256, "bytes": lab.SOURCE_BYTES}
        normalized["themes"] = []
        normalized["assets"][0]["question"] = "</script><script>unsafe()</script>"
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory)
            template = path / "template.html"
            template.write_text('<script type="application/json" id="payload">__LAB_DATA__</script>',
                                encoding="utf-8")
            output = path / "lab.html"
            with mock.patch.object(lab, "load_source", return_value=normalized):
                report = lab.build(path / "source.html", output, template)
            raw = output.read_bytes()
            self.assertEqual(report["bytes"], len(raw))
            self.assertEqual(report["sha256"], lab.sha(raw))
            self.assertEqual(raw.count(b"</script>"), 1)
            text = raw.decode("utf-8").split(">", 1)[1].rsplit("</script>", 1)[0]
            self.assertEqual(json.loads(text)["assets"][0]["question"],
                             "</script><script>unsafe()</script>")
            template.write_text("__LAB_DATA____LAB_DATA__", encoding="utf-8")
            rejected = path / "rejected.html"
            with self.assertRaisesRegex(ValueError, "one __LAB_DATA__ token"):
                lab.build(path / "source.html", rejected, template)
            self.assertFalse(rejected.exists())


if __name__ == "__main__":
    unittest.main()
