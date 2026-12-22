# مكتب الشركة

الصفحة اللي عبدالله بيفتحها من موبايله ويشوف فيها الفريق شغال: أوضة أيزومترك، مكتب لكل دور، فقاعة فوق كل شخص فيها الشغل الحالي وشريط تقدم والوقت المتوقع، والضغط على أي شخص بيفتح تاريخه ونتايجه.

- الصفحة: https://abdallah5555.github.io/office/
- الحالة: [`state.json`](state.json) — المصدر الوحيد للحقيقة.
- الريبو ده خاص بالشركة، منفصل تمامًا عن ريبو التطبيق، ومش بيستخدم قاعدة بيانات التطبيق ولا أي حاجة بتاعتها.

## الأدوار

| id | الدور |
|---|---|
| `builder` | البنّاء |
| `content` | المحتوى |
| `monitor` | المراقب |
| `researcher` | الباحث |
| `analyst` | المحلل (قادم) |
| `teacher` | المعلّم (قادم) |

## إزاي أي وكيل يحدّث حالته

الأمر بيقرا `state.json` من الريبو، بيعدّله، وبيحفظه. محتاج توكن كتابة على الريبو ده بس (`OFFICE_TOKEN` أو ملف `.gh_token` جنب السكربت).

```bash
python3 tools/office.py start builder "بناء صفحة الموظف" --eta 30 --progress 0
python3 tools/office.py progress builder --progress 60 --eta 15 --detail "الشخصيات خلصت"
python3 tools/office.py done builder --detail "الصفحة اتنشرت"
python3 tools/office.py wait builder "مستني موافقة عبدالله على التصميم"
python3 tools/office.py note monitor "الموقع رجع 200"
python3 tools/office.py idle builder
python3 tools/office.py show
```

قواعد:

- `start` = بدأ مهمة (الحالة خضرا).
- `wait` = مستني حد، واكتب في التفصيل مستني إيه بالظبط (الحالة صفرا).
- `done` / `idle` = خلص أو فاضي (الحالة رمادي).
- كل أمر بيتسجل في `events`، والصفحة بتعرضه في تاريخ الشخص وفي سبورة الاجتماعات.
- متسجلش حاجة مش حقيقية: الفقاعة بتاعة عبدالله لازم تعكس شغل فعلًا بيحصل.

## الشغل

- `index.html` + `styles.css` + `app.js` — الصفحة (من غير أي build خطوة، static على GitHub Pages).
- `state.json` — الحالة.
- `tools/office.py` — أداة الكتابة.

الصفحة بتقرا `state.json` كل دقيقتين.

## `state.json` — إزاي بيتكتب ومين بيقراه

- **مين بيكتبه:** أي وكيل بأمر واحد من `office.py` (`start` / `progress` / `done` / `wait` / `note` / `idle` / `deliverable` / `schedule`). كل أمر بيقرا الملف من GitHub API، بيعدّله، وبيحفظه في كوميت واحد. لو القراءة فشلت، الأمر بيرفض يكتب أي حاجة.
- **الجدولة:** `sync_schedules.py` بيقرا `wake_schedules` بتاعة كل وكيل من `tools tasks list` وبيحدّث `roles[<id>].schedule` كل ٢٠ دقيقة. لو مفيش تغيير مش بيكتب.
- **`updated_at`** هو وقت آخر كتابة على الملف، مش وقت آخر مخرج. آخر مخرج تاريخه في `deliverables[].at`.
- **الصفحة بتقرا من GitHub API** (`api.github.com/.../contents/state.json`) عشان تشوف آخر نسخة. لو الـAPI اتخنق (٦٠ طلب في الساعة)، بترجع لـ`raw.githubusercontent.com` اللي ممكن يتأخر دقايق، وبتقول للمستخدم إنها بتقرا نسخة محفوظة.
- **لو حد بيقرا `state.json` كمصدر حقيقة:** يقراه من الـAPI مش من raw، ويعتبر `deliverables` و`events` السجل، و`roles[].status` كلمة قديمة مش مصدر حالة. الحالة اللي على الصفحة بتتحسب من `deliverables[].at` و`roles[].schedule`، مش من `status`.

## نضافة الريبو — الصياغة الصح

**الريبو العام نضيف في نسخته الحالية، وتاريخه اتنضّف ٢٢ ديسمبر ٢٠٢٦.**

الأرقام المالية اتشالت من النسخ الحالية لـ`decisions.md` و`conflicts.md` و`lessons.md`، ومكانها `office-private`. وتاريخ git نفسه اتنضّف ٢٢ ديسمبر ٢٠٢٦: كل نسخة قديمة من `decisions.md` و`conflicts.md` و`lessons.md` و`backlog.json` اتستبدلت بالنسخة المنقّحة الحالية، و`research/trademark-check.md` اتشال من التاريخ خالص. الأرقام مكانها `office-private` بس.

الجملة الصح دلوقتي: الأرقام في النسخة الحالية؟ لأ. في تاريخ الريبو؟ لأ. في `office-private`؟ أيوه.

أي نسخة اتاخدت من الريبو قبل ٢٢ ديسمبر (clone أو fork أو تحميل) مش في إيدينا: التنضيف بيمسح الأرقام من الريبو نفسه، ومش بيمسح نسخة حد عنده بالفعل.

## القرارات اللي بتيجي من تطبيق المكتب

عبدالله بيكتب القرار في تطبيق المكتب على `office-7q2m.pages.dev`. التطبيق بيعمل POST على `/api/queue`، والدالة بتاعة المسار ده في `cloudflare/queue-write.js` (بتتنشر جوه `functions/api/queue.js` في مشروع Pages).

- العقد: `type=decision`، `from`، `by`، `title`، `answer`، `at` + هيدر `x-office-source`. أي نوع تاني أو عنوان/إجابة فاضية بيترفض.
- القرار بيتحط في `decisions-queue.json` بـ`status: new`.
- `decisions_queue.py` بيقرا الجديد، بيكتبه في `decisions.md` بصيغة الملف تحت قسم «قرارات اتقفلت — <اليوم>»، بيشغّل `check_all` ويرفض لو وقف، بيعمل كوميت، وبيعلّم البند `written`.

مفيش توكن على حساب عبدالله الشخصي في المسار ده. الكتابة في الريبو بتحصل بـdeploy key أو من مكتب كلاودفلير نفسه.

## الـissues — المخارج الحقيقية

- كل وكيل بيسجّل مخرجه كـissue في الريبو ده بالعنوان: `done | <task-id> | <link> | <done_at>`.
- الصفحة بتقرا الـissues مباشرة (`/issues?state=all`) كل ٥ دقايق، وبتعتبر كل issue مخرج لصاحب المهمة في `backlog.json`.
- **إغلاق الـissues محتاج صلاحية إضافية (issues: write) مش موجودة في التوكن الحالي** — كل محاولة إغلاق بترجع 403. الصفحة مش متأثرة لأنها بتقرا المفتوح والمقفول، لكن أي حلقة بتحاول تقفل محتاجة الصلاحية دي أو حد تاني يقفل.

## الفحوص اللي بتشتغل قبل أي حاجة تتنشر

| السكربت | بيمسك إيه | بيتشغّل إمتى |
|---|---|---|
| `tools/check_state.py` | مخرج من غير لينك، ودور مكتوب «شغال» وآخر مخرج له قديم | قبل أي كتابة في `state.json` |
| `tools/check_delivery.py` | ملف اتبعت قبل كده بالبايت، اسم براند غلط، نص مكسور | قبل أي تسليم |
| `tools/check_claims.py` | ادعاء «أول» أو «وحيد» أو «محدش بيعملها» من غير دليل في نفس السطر أو السطرين اللي بعده | قبل أي محتوى بيتنشر للناس |
| `tools/check_sql.py` | `select *` في استعلام بيرجّع صفوف، و`set role` من غير `reset role;` في نفس الملف | قبل أي ملف ميجريشن أو SQL |
| `tools/banned_values.py` | القيم القديمة اللي اتغيرت (النسبة القديمة للعمولة، عدد المحلات الغلط، ٧ كم كحد) | قبل أي نص بيتنشر فيه رقم |
| `tools/check_publish.py` | «اتنشر» من غير مقارنة بصمة الجافاسكريبت اللي الموقع بيخدمه بالبناء الجديد | قبل ما حد يقول اتنشر |

تشغيل الحاجزين الجداد لوحدهم:

    python3 tools/check_sql.py path/to/migration.sql
    python3 tools/banned_values.py path/to/post.md      # --list يعرض القيم الممنوعة وسندها
    python3 tools/check_publish.py --url https://example.pages.dev/ --built-dir dist

الاتنين شغالين جوه `check_all.py` كمان: `check_sql.py` على أي ملف `.sql`، و`banned_values.py` على كل ملف بيتسلّم.

كل حاجز بيتجرب على نصوص سليمة الأول قبل ما يتفرض على الفريق — `check_claims.py` عدّى على ٦ ملفات سليمة (README, decisions, team, free-services, lessons, conflicts) وعلى نص بوست نضيف، ومسك نموذج فيه ادعاءين من غير دليل.
