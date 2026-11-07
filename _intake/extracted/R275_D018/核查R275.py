from pathlib import Path
import argparse
import csv
import hashlib
import io
import json
import zipfile

def sha(b):
    return hashlib.sha256(b).hexdigest()

def verify(root, original=None, archive=None):
    sums=json.loads((root/'SHA256SUMS.json').read_bytes())
    actual={p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}
    assert actual==set(sums)|{'SHA256SUMS.json'}, 'File set mismatch'
    for name,item in sums.items():
        b=(root/name).read_bytes()
        assert len(b)==item['bytes'] and sha(b)==item['sha256'], name
        assert not any(part in {'.git','__pycache__'} for part in Path(name).parts), name
        if name.endswith('.json'):json.loads(b)
    index=json.loads((root/'INDEX.json').read_bytes())
    script=index['source']
    assert sha((root/script).read_bytes())==index['source_sha256']=='c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc'
    code={n for n in actual if Path(n).suffix.lower() in {'.js','.py','.pyc','.ts','.sql','.exe','.dll','.ps1','.bat'}}
    assert code=={script,'核查R275.py'}, code
    rules=json.loads((root/index['rules']).read_bytes())
    ids=[r['id'] for r in rules]
    assert len(ids)==len(set(ids))==index['effective_G']==536
    module_ids=[r['id'] for m in index['modules'] for r in json.loads((root/m['file']).read_bytes())]
    assert len(module_ids)==len(set(module_ids))==536 and set(module_ids)==set(ids)
    # 新版裁决包必须使主G与模块副本的规则全文一致，杜绝旧待Grill在模块中复活。
    g_by_id={r['id']:r for r in rules}
    for item in index['modules']:
        for r in json.loads((root/item['file']).read_bytes()):
            assert r==g_by_id[r['id']], 'Stale module duplicate: '+r['id']
    ds=index.get('post_release_user_decisions',[])
    assert [x['id'] for x in ds]==[f'R275-GRILL-D{i:03d}' for i in range(1,len(ds)+1)] and len(ds)==18
    for item in ds:
        assert (root/item['detail']).is_file()
    for rid in ['G-CAND-138','G-CAND-200','G-CAND-207','G-CAND-261','G-CAND-342','G-CAND-359']:
        t=json.dumps(g_by_id[rid],ensure_ascii=False)
        assert '仍待后续多页PID Grill' not in t and '自动退出后是否主动恢复之前名称搜索另待Grill' not in t
    raw='02_现行规则原件_已修正'
    files=list((root/raw).glob('*.json'))
    assert len(files)==24
    non_g=sum(len(json.loads(p.read_bytes())) for p in files if p.name not in {'G_CURRENT_EFFECTIVE_CLEAN.json','DO_NOT_REASK.json','RULE_PRECEDENCE_G557.json'})
    assert non_g==index['non_G_original_rows']==572
    assert len(json.loads((root/raw/'DO_NOT_REASK.json').read_bytes()))==index['do_not_reask']==123
    rows=list(csv.DictReader(io.StringIO((root/index['implementation_map']).read_text(encoding='utf-8-sig'))))
    assert len(rows)==536 and {r['规则ID'] for r in rows}==set(ids)
    assert all(r['新工程实现位置']=='待新E1设计' and r['实际证据']=='未执行' for r in rows)
    assert not any('源码候选' in k for k in rows[0])
    provenance=json.loads((root/'08_来源与校验/R274_保留来源.json').read_bytes())
    for item in provenance:
        assert sha((root/item['target_entry']).read_bytes())==item['sha256']
    if original:
        with zipfile.ZipFile(original) as z:
            old_rows=list(csv.DictReader(io.StringIO(z.read('04_开发执行与验收/G_规则到模块_源码候选_验收矩阵.csv').decode('utf-8-sig'))))
            old_by={r['G决议']:r for r in old_rows}
            new_by={r['规则ID']:r for r in rows}
            field_map={'G决议':'规则ID','主模块编号':'需求模块','主模块':'模块名称','主题':'主题','完整规则文件':'权威规则文件','对应待建验收门槛':'验收计划'}
            assert len(old_rows)==len(old_by)==len(new_by)==536
            assert set(old_by)==set(new_by)
            for rid,a in old_by.items():
                assert all((a[k]==new_by[rid][v]) if k!='主题' else (a[k]==new_by[rid][v] or (rid in index.get('curated_rule_ids',[]) and new_by[rid][v]==g_by_id[rid]['topic'])) for k,v in field_map.items()),rid
            expected_raw={n for n in z.namelist() if n.startswith(raw+'/') and n.endswith('.json')}
            mapped={item['source_entry'] for item in provenance}
            assert expected_raw<=mapped
            for item in provenance:
                assert sha(z.read(item['source_entry']))==item.get('original_R274_sha256',item['sha256']),item['source_entry']; assert item.get('mode')!='byte_preserved' or z.read(item['source_entry'])==(root/item['target_entry']).read_bytes(),item['source_entry']
    if archive:
        with zipfile.ZipFile(archive) as z:
            assert len(z.namelist())==len(set(z.namelist()))==len(actual)
            assert set(z.namelist())==actual
            assert z.testzip() is None
            for n in z.namelist():assert z.read(n)==(root/n).read_bytes(),n
    print(json.dumps({'status':'PASS_PACKAGE_CHECKS_ONLY','files':len(actual),'G':536,'nonG':572,'do_not_reask':123,'byte_preserved_entries':sum(x.get('mode')=='byte_preserved' for x in provenance),'module_G_coverage':536,'business_code_files':1,'utility_scripts':1,'old_implementation_payloads':0,'source_archive_compared':bool(original),'zip_compared':bool(archive),'functional_tests_executed':False},ensure_ascii=False))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--root',type=Path,default=Path(__file__).resolve().parent)
    p.add_argument('--r274',type=Path)
    p.add_argument('--zip',type=Path)
    a=p.parse_args()
    verify(a.root,a.r274,a.zip)
