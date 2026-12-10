import copy,hashlib,io,json,tempfile,unittest,zipfile
from pathlib import Path
from PIL import Image
from audit_detail_packs import audit

def png(color):
    out=io.BytesIO();Image.new('RGB',(1536,1024),color).save(out,format='PNG');return out.getvalue()

class DetailPackAuditTest(unittest.TestCase):
    def fixture(self):
        files={'a-head.png':png((100,110,120)),'b-foot.png':png((130,140,150))}
        rows=[dict(file=name,id=name[:-4],speciesId=sid,sha256=hashlib.sha256(raw).hexdigest(),nativePixels=[1536,1024],origin='gpt-images',upscaled=False,scienceReview='pending',rightsReview='pending') for (name,raw),sid in zip(files.items(),['a','b'])]
        first=dict(speciesId='a',masterSHA256='1'*64)
        spec=dict(schema=1,releaseAllowed=False,configs=[dict(speciesId='b',masterSHA256='2'*64)],dedicated=rows)
        registry=dict(volume='vol01',drafts=[],revisionTrials=[])
        return files,spec,first,registry

    def pack(self,path,files,spec,mutate=None,extra=None):
        manifest=dict(schema=1,mode='draft-not-for-sale',releaseAllowed=False,items=[dict((k,v) for k,v in row.items() if k not in ('id','speciesId'))|{'bytes':len(files[row['file']])} for row in spec['dedicated'] if row['file'] in files])
        if mutate:mutate(manifest)
        with zipfile.ZipFile(path,'w',compression=zipfile.ZIP_DEFLATED) as z:
            for name,raw in files.items():z.writestr(name,raw)
            z.writestr('candidate-manifest.json',json.dumps(manifest))
            if extra:z.writestr(extra,b'wrong')
        return path

    def test_partial_and_union_read_only(self):
        files,spec,first,registry=self.fixture()
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a=self.pack(root/'a.zip',{'a-head.png':files['a-head.png']},spec);b=self.pack(root/'b.zip',files,spec)
            before=[p.read_bytes() for p in [a,b]]
            part=audit([a],spec,first,registry);self.assertEqual(part['missingDedicated'],['b-foot.png']);self.assertFalse(part['dedicatedInventoryComplete'])
            full=audit([a,b],spec,first,registry);self.assertEqual((full['registeredDedicated'],full['verifiedDedicated'],full['identicalOverlaps']),(2,2,1));self.assertTrue(full['dedicatedInventoryComplete'])
            self.assertFalse(full['wholeOriginalsChecked']);self.assertFalse(full['completeCollectionBuildVerified']);self.assertFalse(full['releaseAllowed']);self.assertEqual(full['scienceReview'],'pending')
            self.assertEqual([p.read_bytes() for p in [a,b]],before)
    def test_bad_archives_fail_closed(self):
        files,spec,first,registry=self.fixture()
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            for i,mut in enumerate([lambda m:m.update(releaseAllowed=True),lambda m:m['items'][0].update(bytes=0),lambda m:m['items'][0].update(nativePixels=[1,1]),lambda m:m['items'].append(m['items'][0])]):
                path=self.pack(root/f'bad{i}.zip',files,spec,mutate=mut)
                with self.assertRaises(ValueError):audit([path],spec,first,registry)
            path=self.pack(root/'path.zip',files,spec,extra='../escape.png')
            with self.assertRaises(ValueError):audit([path],spec,first,registry)
            bad=dict(files);bad['a-head.png']=png((10,20,30));path=self.pack(root/'digest.zip',bad,spec)
            with self.assertRaises(ValueError):audit([path],spec,first,registry)
            path=self.pack(root/'valid.zip',files,spec)
            blocked=copy.deepcopy(registry);blocked['revisionTrials']=[{'variants':[{'sha256':spec['dedicated'][0]['sha256'],'status':'revision-required'}]}]
            with self.assertRaises(ValueError):audit([path],spec,first,blocked)
if __name__=='__main__':unittest.main()
