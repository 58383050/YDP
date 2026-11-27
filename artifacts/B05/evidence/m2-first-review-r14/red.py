import io, sys
pairs = [
    ('D:/program files/tools/codeg-YDP/src/web/waterfall/WaterfallPage.vue',
     'const pageItems = payload.items;', 'const pageItems = payload.items ?? [];'),
    ('D:/program files/tools/codeg-YDP/src/web/waterfall/WaterfallPage.vue',
     'this.pageCount = payload.pageCount;', 'this.pageCount = payload.pageCount ?? 0;'),
    ('D:/program files/tools/codeg-YDP/src/web/shell/store.js',
     'wf.viewId = viewId;', 'wf.viewId = viewId ?? null;'),
    ('D:/program files/tools/codeg-YDP/src/web/shell/store.js',
     'wf.version = version;', 'wf.version = Number(version) || 0;'),
    ('D:/program files/tools/codeg-YDP/src/web/shell/store.js',
     'wf.page = page;', 'wf.page = Number.isInteger(page) && page >= 1 ? page : 1;'),
]
files = {}
for path, old, new in pairs:
    if path not in files:
        files[path] = io.open(path, encoding='utf-8').read()
    assert files[path].count(old) == 1, (path, old, files[path].count(old))
    files[path] = files[path].replace(old, new)
for path, s in files.items():
    io.open(path, 'w', encoding='utf-8', newline='\n').write(s)
    print('RED_APPLIED', path, len(s.encode('utf-8')))
