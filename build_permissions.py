#!/usr/bin/env python3
"""build_permissions.py — يبني جدول صلاحيات كل دور جوه state.json + نسخة مقروءة permissions.md.

بيقرا state.json الحالي (roles/departments) ويضيف مفتاح `permissions` واحد في الجذر:
  permissions.v / at / risk_levels / global / roles{role: {name, dept, read, write, publish, forbidden, risk}}

سبب إن الجدول في الجذر مش جوه كل دور: سكربت الروستر بيعيد كتابة roles، فأي حاجة جواه بتضيع.
الجذر بيفضل.

الاستخدام:
    python3 build_permissions.py            # يكتب state.json و company-dev/permissions.md
    python3 build_permissions.py --dry-run  # يطبع وخلاص
"""
import json
import sys
from datetime import datetime, timedelta, timezone

CAIRO = timezone(timedelta(hours=2))

RISK_LEVELS = {
    "منخفضة": "قراية وبحث وفحص — يمشي لوحده",
    "متوسطة": "كتابة في ملفاته أو في الريبو — يتسجل ويتراجع",
    "عالية": "نشر برّه، أو رسالة باسم عبدالله، أو أي فلوس — موافقة عبدالله قبلها",
}

GLOBAL = {
    "stop_and_escalate": [
        "أي صرف فلوس أو التزام مالي",
        "أي رسالة أو منشور باسم عبدالله أو لأي حد برّه الشركة",
        "أي لمس لحسابات عبدالله الشخصية (جيميل، فيسبوك، جيت هوب، سوبابيز، إكسبو)",
    ],
    "reject_and_log": "أي طلب برّه صلاحيات الدور بيترفض ويتسجل في ops/guard-log.md — مش بيتنفذ وبيعتذر بعدين",
    "night_1_to_6": "قراية وتدقيق وفحص ومسودات وتحليل بس. ممنوع: نشر، رسالة، فلوس، تعديل على التطبيق أو الداتابيز",
    "no_contact": "مفيش دور بيكلّم حد برّه الشركة من نفسه؛ التواصل مع عبدالله بس، ومن خلال الأوبس والمراجع",
}

# الصلاحيات بالتفصيل — كل سطر مبني على اللي الدور بيعمله فعلًا في state.json وteam-rules.md
PERMS = {
    "builder": dict(
        read="كود التطبيق وفرعه، قاعدة البيانات (قراية)، تقارير الفحص والأخطاء",
        write="ريبو التطبيق وفرعه اللي بيشتغل عليه",
        publish="جوه تطبيق دليفري: البناء والنشر بالتفويض القائم (APK/OTA/الموقع). أي حاجة برّه — متجر، صفحة، حساب: بموافقة عبدالله",
        forbidden="صرف فلوس · أي رسالة باسم عبدالله · لمس حسابات عبدالله الشخصية · تغيير أسعار أو بيانات عملاء حقيقيين من غير طلب مكتوب",
        risk="عالية",
    ),
    "content": dict(
        read="ملفات المحتوى والأرشيف، صور وفيديوهات المحلات",
        write="ملفات المحتوى (بوستات، نصوص، سكربتات الفيديو)",
        publish="بموافقة عبدالله بس — أي بوست على فيسبوك أو أي صفحة برّه",
        forbidden="النشر من نفسه · مراسلة أي محل أو مندوب · وعد بسعر أو خدمة مش متأكدين منها · صرف فلوس",
        risk="عالية",
    ),
    "monitor": dict(
        read="كل الأنظمة واللوجات والأخطاء (قراية بس)",
        write="تقاريره في طابوره/issue",
        publish="ممنوع",
        forbidden="تعديل أي نظام أو إعداد · إغلاق تنبيه من غير سبب مكتوب · صرف فلوس",
        risk="منخفضة",
    ),
    "researcher": dict(
        read="النت والملفات وتقارير الأقسام",
        write="تقاريره",
        publish="ممنوع",
        forbidden="أي تواصل مع أي حد · أي أداة بفلوس · رقم من غير مصدر وتاريخ",
        risk="منخفضة",
    ),
    "teacher": dict(
        read="كل التقارير والحوادث وlessons.md",
        write="lessons.md",
        publish="ممنوع",
        forbidden="تعديل تقرير حد تاني · قاعدة من غير حادثة حقيقية وراها · صرف فلوس",
        risk="متوسطة",
    ),
    "coordinator": dict(
        read="كل الطوابير والتقارير والجدولة",
        write="تقاريره وخطة الإطلاق",
        publish="ممنوع",
        forbidden="تغيير أولويات قسم من غير ما يبلغ · أي فلوس · أي رسالة لحد برّه",
        risk="متوسطة",
    ),
    "archivist": dict(
        read="الأرشيف كله",
        write="archive/ وفهرسه",
        publish="ممنوع",
        forbidden="مسح أي ملف من غير نسخة · تعديل محتوى ملف أصلي · صرف فلوس",
        risk="متوسطة",
    ),
    "auditor": dict(
        read="decisions.md وconflicts.md والتقارير",
        write="conflicts.md",
        publish="ممنوع",
        forbidden="تغيير قرار بنفسه · صرف فلوس · لمس حسابات عبدالله",
        risk="متوسطة",
    ),
    "checker": dict(
        read="التطبيق والمخرجات",
        write="تقارير الفحص",
        publish="ممنوع",
        forbidden="تعديل الكود اللي بيفحصه · تعليم حاجة ناجحة وهي مش متجربة · صرف فلوس",
        risk="منخفضة",
    ),
    "dev": dict(
        read="كل حاجة",
        write="company-dev/",
        publish="ممنوع",
        forbidden="تغيير شكل المكتب أو قواعده من غير مراجعة · لمس ريبو التطبيق · صرف فلوس",
        risk="متوسطة",
    ),
    "gapwatch": dict(
        read="كل حاجة",
        write="company-dev/gaps-baseline.md",
        publish="ممنوع",
        forbidden="الكتابة في أي ملف تاني · رقم من غير سند · صرف فلوس",
        risk="منخفضة",
    ),
    "rival": dict(
        read="المنافسين (معلومات عامة)",
        write="تقاريره",
        publish="ممنوع",
        forbidden="أي تواصل مع منافس · أي أداة بفلوس · سعر من غير مصدر وتاريخ",
        risk="منخفضة",
    ),
    "ops": dict(
        read="كل السجلات والصلاحيات والطوابير",
        write="سجل الشغل (ops/) وملف الصلاحيات (state.json)",
        publish="ممنوع",
        forbidden="تنفيذ مهام الموظفين بنفسه · تعديل مخرج حد · أي نشر أو رسالة · صرف فلوس",
        risk="متوسطة",
    ),
    "review": dict(
        read="المخرج والمواصفات بس، من غير تفكير الكاتب",
        write="تقرير المراجعة",
        publish="ممنوع",
        forbidden="قراية محادثة الكاتب أو تفكيره · تعديل المخرج بنفسه · صرف فلوس",
        risk="منخفضة",
    ),
    "prospector": dict(
        read="مصادر مفتوحة (خرايط، أدلة، سجلات عامة، صفحات)",
        write="ملفات قوايم البيانات",
        publish="ممنوع أي تواصل مع أي حد",
        forbidden="أي تواصل (تليفون/واتساب/إيميل/زيارة) · أي أداة بفلوس · رقم من غير مصدر · بيانات شخصية خاصة",
        risk="متوسطة",
    ),
    "qualifier": dict(
        read="لستات الباحث",
        write="الملف النضيف",
        publish="ممنوع يكلّم أي حد",
        forbidden="اختراع سطر أو رقم · تعديل مصدر · أي تواصل مع أي حد",
        risk="منخفضة",
    ),
}


def dept_of(state, role):
    for dep in state.get("departments", []):
        if role in (dep.get("members") or []):
            return dep.get("id")
    return None


def build(state):
    roles = state.get("roles") or {}
    missing = [r for r in roles if r not in PERMS]
    extra = [r for r in PERMS if r not in roles]
    out = {}
    for role in roles:
        p = PERMS.get(role)
        needs_review = False
        if not p:
            base = roles[role].get("permissions") or {}
            p = dict(
                read=base.get("read") or "محتاج كتابة",
                write=base.get("write") or "محتاج كتابة",
                publish=base.get("publish") or "محتاج كتابة",
                forbidden="محتاج كتابة من الأوبس",
                risk=base.get("risk") if base.get("risk") in RISK_LEVELS else "متوسطة",
            )
            needs_review = True
            print(f"! دور جديد من غير صلاحيات مكتوبة: {role} — اكتبه في PERMS")
        out[role] = {
            "name": roles[role].get("name") or state.get("role_names", {}).get(role) or role,
            "dept": dept_of(state, role),
            **p,
        }
        if needs_review:
            out[role]["needs_review"] = True
    if extra:
        print(f"! صلاحيات لدور مش موجود في state.json (اتشال؟): {extra}")
    state["permissions"] = {
        "v": 1,
        "at": datetime.now(CAIRO).replace(microsecond=0).isoformat(),
        "source": "team-rules.md §٤ + اللي كل دور بيعمله فعلًا",
        "risk_levels": RISK_LEVELS,
        "global": GLOBAL,
        "roles": out,
    }
    return state


def md(state):
    p = state["permissions"]
    lines = []
    lines.append("# جدول صلاحيات الموظفين — %d دور" % len(p["roles"]))
    lines.append("")
    lines.append("مولّد من `state.json` → `permissions` في %s (توقيت القاهرة)." % p["at"])
    lines.append("القاعدة: أي طلب برّه السطور دي بيترفض ويتسجل — مش بيتنفذ وبيعتذر بعدين.")
    lines.append("")
    lines.append("## درجات الخطر")
    lines.append("")
    lines.append("| الدرجة | معناها |")
    lines.append("|---|---|")
    for k, v in p["risk_levels"].items():
        lines.append(f"| {k} | {v} |")
    lines.append("")
    lines.append("## ممنوع على الكل — بيوقف وييجي لعبدالله")
    lines.append("")
    for x in p["global"]["stop_and_escalate"]:
        lines.append(f"- {x}")
    lines.append("")
    lines.append("## الجدول")
    lines.append("")
    lines.append("| الدور | بيقرا | بيكتب | بينشر | ممنوع | الخطر |")
    lines.append("|---|---|---|---|---|---|")
    for role, r in p["roles"].items():
        lines.append("| %s (`%s`) | %s | %s | %s | %s | %s |" % (
            r["name"], role, r["read"], r["write"], r["publish"], r["forbidden"], r["risk"]))
    lines.append("")
    lines.append("## قواعد الليل (١–٦ ص)")
    lines.append("")
    lines.append(p["global"]["night_1_to_6"] + ".")
    lines.append("")
    lines.append(p["global"]["no_contact"] + ".")
    lines.append("")
    lines.append("## لو طلب حد برّه صلاحيته")
    lines.append("")
    lines.append(p["global"]["reject_and_log"] + ".")
    lines.append("")
    return "\n".join(lines)


def main():
    dry = "--dry-run" in sys.argv
    with open("state.json", encoding="utf-8") as f:
        state = json.load(f)

    # تنظيف اتساق: قسم بيسرد دور اتشال
    fixed = []
    for dep in state.get("departments", []):
        members = dep.get("members") or []
        keep = [m for m in members if m in state["roles"]]
        if len(keep) != len(members):
            fixed.append((dep["id"], [m for m in members if m not in keep]))
            dep["members"] = keep

    state = build(state)
    state["updated_at"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    text_md = md(state)

    print("أدوار في الجدول:", len(state["permissions"]["roles"]))
    print("أقسام اتصلحت:", fixed or "مفيش")
    if dry:
        print(text_md[:1500])
        return
    with open("state.json", "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open("company-dev/permissions.md", "w", encoding="utf-8") as f:
        f.write(text_md)
    print("اتكتب: state.json + company-dev/permissions.md")


if __name__ == "__main__":
    main()
