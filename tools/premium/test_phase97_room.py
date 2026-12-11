import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from build_phase97_room import SPECS, ROOT, HERE, read_phase, build
class Phase97RoomTest(unittest.TestCase):
    def test_archive_is_pinned(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"wrong.zip";p.write_bytes(b"wrong")
            for phase in SPECS:
                with self.assertRaisesRegex(ValueError,"archive mismatch"):
                    read_phase(p,phase)
    def test_refuse_output_in_repository(self):
        with self.assertRaisesRegex(ValueError,"private output"):
            build({},ROOT/"phase97-test-output.html")
    def test_template_and_private_build_gate(self):
        s=(HERE/"phase97-room.html").read_text(encoding="utf-8")
        self.assertEqual(s.count("__ROOM_DATA__"),1)
        self.assertIn("公開／販売／児童配布不可",s)
        self.assertIn("connect-src 'none'",s)
        self.assertNotIn("localStorage",s)
        self.assertIn("reviewApproval:'not-granted'",s)
        rooms=[{"views":[],"comparison":[]}] * 3
        with tempfile.TemporaryDirectory() as d, patch("build_phase97_room.read_phase",side_effect=rooms):
            with self.assertRaisesRegex(ValueError,"view inventory"):
                build({n:Path(d) for n in SPECS},Path(d)/"review.html")
if __name__=="__main__":unittest.main()
