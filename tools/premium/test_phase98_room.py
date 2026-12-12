import unittest
import tempfile
from pathlib import Path
from build_phase98_room import HERE, SPECIES, RECOVERED, RABBIT_CROPS, load_beetle, load_rabbit, load_recovered, build
class Phase98RoomTest(unittest.TestCase):
    def test_input_digest_gate(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'invalid';p.write_bytes(b'not the registered file')
            for loader in (load_beetle,load_rabbit,load_recovered):
                with self.assertRaisesRegex(ValueError,'digest mismatch'):
                    loader(p)
    def test_inventory_and_flags(self):
        self.assertEqual(len(SPECIES),4)
        self.assertEqual(len(RECOVERED),6)
        self.assertEqual(len(RABBIT_CROPS),3)
        self.assertEqual(len({(r[1],r[2]) for r in RECOVERED}),6)
        self.assertEqual({r[2] for r in RECOVERED if r[7]},{'feet','head'})
    def test_template(self):
        s=(HERE/'phase98-room.html').read_text(encoding='utf-8')
        self.assertEqual(s.count('__ROOM_DATA__'),1)
        for x in ('species-tabs','未審査','公開／販売／児童配布不可',"connect-src 'none'","reviewApproval:'not-granted'"):
            self.assertIn(x,s)
        self.assertNotIn('localStorage',s)
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/'exists.html';out.write_text('existing')
            with self.assertRaisesRegex(ValueError,'private output'):
                build(None,None,None,out,None)
            self.assertEqual(out.read_text(),'existing')
if __name__=='__main__':unittest.main()
