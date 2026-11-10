# -*- coding: utf-8 -*-
# r4 §三(b): 0-caller function self-audit, consolidated table.
# Reads only fill.json (current final state) + the locked caller data below.
import json, re, os

d = json.load(open('artifacts/B03/fill.json', encoding='utf-8'))
R = d['rows']

# current 75 已实现 + the two r4 B-1 downgrades = baseline 77
cur_impl = sorted([s for s, v in R.items() if v['status'] == '已实现'], key=int)
baseline77 = sorted(set(cur_impl) | {'560', '579'}, key=int)

# 24 zero-caller public functions (from _r4_final.out / _r4_callers2.out)
# name -> (def file:line, src NAME( calls, src value-refs, test NAME( calls)
F = {
 'applyArtistNames':   ('src/server/identity/names.js:22', 0, 0, 15),
 'autoAssociate':      ('src/server/identity/binding.js:156', 0, 0, 22),
 'checkArchivedAccounts':('src/server/account-health/probe-runner.js:100', 0, 1, 1),
 'confirmArtist':      ('src/server/identity/binding.js:55', 0, 0, 2),
 'cumulativeCheckDays':('src/server/account-health/probe-plan.js:24', 0, 0, 1),
 'effectiveOwnership': ('src/server/attribution/ownership.js:72', 0, 0, 4),
 'falsifyAlias':       ('src/server/identity/names.js:68', 0, 0, 4),
 'handle':             ('src/server/http.js:89', 0, 0, 0),
 'httpGet':            ('src/server/platform/http-get.js:5', 0, 2, 5),
 'membershipOf':       ('src/server/identity/societies.js:91', 0, 0, 5),
 'mergeArtistFolders': ('src/server/library/renamer.js:275', 0, 1, 12),
 'planAfterCatchup':   ('src/server/account-health/probe-plan.js:61', 0, 0, 2),
 'publishPanel':       ('src/server/main.js:31', 0, 1, 0),
 'publishReview':      ('src/server/main.js:32', 0, 2, 0),
 'registerArtist':     ('src/server/identity/binding.js:45', 0, 0, 61),
 'renameArtist':       ('src/server/identity/names.js:34', 0, 0, 7),
 'renameArtistFolder': ('src/server/library/renamer.js:205', 0, 1, 16),
 'resolveArchiveTarget':('src/server/attribution/ownership.js:104', 0, 0, 4),
 'resolveMainSource':  ('src/server/attribution/ownership.js:159', 0, 0, 4),
 'restoreAlias':       ('src/server/identity/names.js:78', 0, 0, 2),
 'runProbe':           ('src/server/account-health/probe-runner.js:65', 0, 1, 26),
 'societyWorksForArtist':('src/server/attribution/ownership.js:118', 0, 0, 3),
 'sourceProjection':   ('src/server/attribution/ownership.js:132', 0, 0, 2),
 'togglePanel':        ('src/web/shell/store.js:15', 0, 3, 0),
}
fnames = sorted(F)

# Window A (dedicated _r4_final.out 23 rows): anchored module derived from
# ev/loc file anchors incl. test-file -> module mapping.
A = {
 '72':['names.js'], '146':['probe-plan.js'], '147':['probe-plan.js'],
 '150':['probe-plan.js'], '151':['probe-plan.js'], '153':['probe-plan.js'],
 '159':['probe-runner.js'], '160':['probe-runner.js'], '165':['probe-runner.js'],
 '168':['probe-runner.js'], '169':['probe-plan.js'],
 '537':['binding.js'], '538':['binding.js'], '539':['binding.js'], '540':['binding.js'],
 '541':['names.js'], '543':['binding.js'], '548':['binding.js'], '549':['binding.js'],
 '550':['names.js'], '560':['probe-runner.js'], '562':['names.js'], '563':['names.js'],
}
# Window B (literal src/server/*.js paths in ev+loc, re-checked this round)
B = {}
for s in baseline77:
    blob = R[s]['ev'] + '|' + R[s]['loc']
    mods = sorted(set(os.path.basename(p) for p in re.findall(r'src/server/[A-Za-z0-9_/]+\.js', blob)))
    if mods:
        B[s] = mods

mod_fn = {}
for n, (loc, c, r, t) in F.items():
    mod_fn.setdefault(os.path.basename(loc.split(':')[0]), []).append(n)

# Restrict both windows to rows whose anchored module actually HAS a zero-caller fn.
A2 = {s: m for s, m in A.items() if any(x in mod_fn for x in m)}
B2 = {s: [x for x in m if x in mod_fn] for s, m in B.items()}
B2 = {s: m for s, m in B2.items() if m}
union = sorted(set(A2) | set(B2), key=int)
print('=== §三(b) SUMMARY ===')
print('current 已实现 =', len(cur_impl), '| baseline77 =', len(baseline77))
print('zero-caller public functions (excl. 280 constants) =', len(F))
print('Window A (dedicated anchored-module, has 0-caller fn) rows =', len(A2))
print('Window B (literal src/server path, has 0-caller fn) rows   =', len(B2))
print('Union rows =', len(union))
print('Rows in A2 not in B2 =', sorted(set(A2)-set(B2), key=int))
print('Rows in B2 not in A2 =', sorted(set(B2)-set(A2), key=int))
print('Window B rows whose anchored modules have NO 0-caller fn (out of scope) =',
      len(set(B)-set(B2)))
lit = [(s, R[s]['id'], [f for f in fnames if f in R[s]['ev']+R[s]['loc']+R[s]['plan']]) for s in baseline77]
lit = [x for x in lit if x[2]]
print('baseline77 rows literally citing a zero-caller fn symbol =', len(lit), lit)
print()
print('=== §三(b) UNION TABLE (only rows anchoring a module w/ >=1 zero-caller fn) ===')
print('seq|id|win|anchored-mods|zero-caller-fns(src_calls/src_refs/test_calls)|disposition')
for s in union:
    mods = sorted(set(A2.get(s, []) + B2.get(s, [])))
    fns = []
    for m in mods:
        for n in mod_fn.get(m, []):
            loc, c, r, t = F[n]
            fns.append('%s(%d/%d/%d)' % (n, c, r, t))
    win = ('A' if s in A2 else '') + ('B' if s in B2 else '') or '-'
    if s == '560':
        disp = '降级(B-1, 本轮 §二)'
    else:
        disp = '保留'
    print('ROW|%s|%s|%s|%s|%s|%s' % (s, R[s]['id'], win, ','.join(mods), ','.join(fns), disp))
print()
print('=== 24-FUNCTION FULL INVENTORY ===')
for n in fnames:
    loc, c, r, t = F[n]
    print('%s|%s|src_calls=%d|src_refs=%d|test_calls=%d' % (n, loc, c, r, t))
