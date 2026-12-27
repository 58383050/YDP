import io
files = [
    'tests/integration/b03/486-disputed-p-source.test.mjs',
    'tests/integration/b03/473-main-author-view.test.mjs',
    'tests/integration/b03/479-society-archive.test.mjs',
]
for p in files:
    s = io.open(p, encoding='utf-8').read()
    s = s.replace("source: 'y'", "source: 'Y'")
    s = s.replace("source: 'p'", "source: 'P'")
    s = s.replace("'p', '9001'", "'P', '9001'")
    s = s.replace("'p', ?, 'available'", "'P', ?, 'available'")
    s = s.replace("source === 'p'", "source === 'P'")
    s = s.replace("s.source === 'p'", "s.source === 'P'")
    s = s.replace("displaySource, 'p'", "displaySource, 'P'")
    s = s.replace("source, 'p')", "source, 'P')")
    s = s.replace("displaySource, 'y'", "displaySource, 'Y'")
    s = s.replace("source, 'y')", "source, 'Y')")
    s = s.replace("row.source === 'p'", "row.source === 'P'")
    s = s.replace("row.source === 'y'", "row.source === 'Y'")
    io.open(p, 'w', encoding='utf-8').write(s)
print('ok')
