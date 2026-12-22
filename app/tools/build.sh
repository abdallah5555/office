#!/usr/bin/env bash
# يبني نسخة النشر: ياخد public، يحط رقم بناء جديد في sw.js وindex.html، ويطلع dist
set -e
cd "$(dirname "$0")/.."
ID="$(date +%Y%m%d%H%M%S)"
rm -rf dist && cp -r public dist
python3 - "$ID" <<'PY'
import sys, pathlib
bid = sys.argv[1]
for p in pathlib.Path('dist').rglob('*'):
    if p.is_file() and p.suffix in {'.js', '.html', '.webmanifest'}:
        s = p.read_text(encoding='utf-8')
        if '__BUILD_ID__' in s:
            p.write_text(s.replace('__BUILD_ID__', bid), encoding='utf-8')
print('build id', bid)
PY
grep -o 'office-[0-9]*' dist/sw.js | head -1
