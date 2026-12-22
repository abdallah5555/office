#!/usr/bin/env bash
# نشر التطبيق على selim-group + فحص آلي بعد النشر.
# الاستخدام: bash tools/deploy.sh "رسالة الكوميت"
# بيوقف ويقول لو الفحص فشل — النشر مبيتعدّش ناجح من غير فحص.
set -uo pipefail
cd "$(dirname "$0")/.."

MSG="${1:-office app: update}"
TOKEN_FILE=/home/sandbox/.vault/cloudflare-api-token-pages-deploy-05a5ab/password
ACCOUNT=1f30ccf3d8d7bbf5ee70ce709d28d4eb
PW_FILE=/home/sandbox/.vault/item-27663b/password

echo "== ١) بناء"
BUILD=$(bash tools/build.sh | awk '/build id/{print $3}') || { echo "فشل البناء"; exit 1; }
[ -z "$BUILD" ] && { echo "مفيش build id"; exit 1; }
echo "build: $BUILD"

echo "== ٢) نشر"
CLOUDFLARE_API_TOKEN="$(cat $TOKEN_FILE)" CLOUDFLARE_ACCOUNT_ID="$ACCOUNT" \
  npx --yes wrangler@4 pages deploy dist --project-name selim-group --branch main --commit-dirty=true 2>&1 | tail -3 \
  || { echo "فشل النشر"; exit 1; }

echo "== ٣) استنى انتشار النسخة الجديدة"
for i in $(seq 1 10); do
  sleep 8
  if curl -s "https://selim-group.pages.dev/sw.js?v=$(date +%s%N)" | grep -q "office-$BUILD"; then echo "النسخة ظهرت"; break; fi
done

echo "== ٤) فحص الأرقام (invariants)"
node tools/invariants.mjs --url "https://selim-group.pages.dev/?v=$(date +%s)" --pwfile "$PW_FILE" > /tmp/inv.json 2>/tmp/inv.err
INV=$?
python3 - <<'PY'
import json,sys
try: d=json.load(open('/tmp/inv.json'))
except Exception as e: print("مش قادر أقرا نتيجة الفحص:", e); sys.exit(1)
x=d['data']
print("الموظفين:", x['roles'], "| مجموع السطور:", x['sumRows'], "| رقم الإحصاء:", x['totalShown'])
print("سطور المبنى:", ", ".join(f"{r['dept']}={r['shown']}" for r in x['rows']))
if not d['ok']:
    print("فحص الأرقام فشل:"); [print(" -", f) for f in d['fails']]; sys.exit(1)
print("فحص الأرقام: سليم")
PY
if [ $? -ne 0 ]; then echo "!!! فحص الأرقام فشل — النشر مش مقبول"; exit 2; fi

echo "== ٥) فحص الشاشات (مفيش سحب أفقي / مفيش شاشة بيضا / مفيش اسم إنجليزي)"
node tools/livecheck.mjs --url "https://selim-group.pages.dev/" --pwfile "$PW_FILE" > /tmp/livecheck.json 2>/tmp/livecheck.err
python3 - <<'PY'
import json,sys,re
try: d=json.load(open('/tmp/livecheck.json'))
except Exception as e: print("مش قادر أقرا نتيجة فحص الشاشات:", e); sys.exit(1)
latin=['review','prospector','qualifier','builder','content','monitor','researcher','teacher','coordinator','archivist','analyst','auditor','checker','gapwatch','rival','ops','dev']
bad=[]
for t in d.get('tabs',[]):
    txt=t.get('text','')
    if t.get('sw')>t.get('vw'): bad.append(f"{t['tab']}@{t['w']}: سحب أفقي")
    if len(txt)<300: bad.append(f"{t['tab']}@{t['w']}: شاشة فاضية ({len(txt)} حرف)")
    hits=[w for w in latin if re.search(r'(?<![A-Za-z])'+w+r'(?![A-Za-z])', txt)]
    if hits: bad.append(f"{t['tab']}@{t['w']}: أسماء إنجليزي {hits}")
if bad:
    print("فحص الشاشات فشل:"); [print(" -", b) for b in bad]; sys.exit(1)
print("فحص الشاشات: سليم في", len(d.get('tabs',[])), "حالة")
PY
if [ $? -ne 0 ]; then echo "!!! فحص الشاشات فشل"; exit 3; fi

echo "== تم: النسخة $BUILD شغالة ومفحوصة"
