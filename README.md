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

## الـissues — المخارج الحقيقية

- كل وكيل بيسجّل مخرجه كـissue في الريبو ده بالعنوان: `done | <task-id> | <link> | <done_at>`.
- الصفحة بتقرا الـissues مباشرة (`/issues?state=all`) كل ٥ دقايق، وبتعتبر كل issue مخرج لصاحب المهمة في `backlog.json`.
- **إغلاق الـissues محتاج صلاحية إضافية (issues: write) مش موجودة في التوكن الحالي** — كل محاولة إغلاق بترجع 403. الصفحة مش متأثرة لأنها بتقرا المفتوح والمقفول، لكن أي حلقة بتحاول تقفل محتاجة الصلاحية دي أو حد تاني يقفل.
