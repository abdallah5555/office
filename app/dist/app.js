/* مكتب الشركة — تطبيق الموبايل */
(() => {
  "use strict";

  const ROLES = {
    builder:    { name: "البنّاء",        emoji: "🛠️", dept: "zewoo",       does: "بيكتب الكود ويصلّح الأعطال وينشر التعديلات." },
    content:    { name: "المحتوى",        emoji: "🎬", dept: "zewoo",       does: "بيكتب إعلانات المحلات والمناديب ويجهّز صورها." },
    monitor:    { name: "المراقب",        emoji: "👁️", dept: "main",        does: "بيراقب السيرفر والأخطاء وينبّه أول ما حاجة تقع." },
    researcher: { name: "الباحث",         emoji: "🔎", dept: "main",        does: "بيدور على معلومات السوق والأسعار ويجيب مصدرها." },
    analyst:    { name: "المحلل",         emoji: "📊", dept: "main",        does: "بيحلل أرقام الطلبات والتكاليف ويطلع منها قرار." },
    teacher:    { name: "المعلّم",        emoji: "🎓", dept: "main",        does: "بيحوّل كل غلطة حصلت لقاعدة مكتوبة." },
    coordinator:{ name: "المنسّق",        emoji: "🧭", dept: "main",        does: "بيوزّع الشغل بين الموظفين ويتابع أي تعارض بينهم." },
    archivist:  { name: "أمين الأرشيف",   emoji: "🗂️", dept: "main",        does: "بيرتّب الملفات والقرارات في مكان واحد." },
    auditor:    { name: "مدقّق القرارات", emoji: "🔍", dept: "zewoo",       does: "بيراجع القرارات القديمة ويتأكد إنها لسه صح." },
    checker:    { name: "الفحص الشامل",   emoji: "🧪", dept: "zewoo",       does: "بيفحص الشغل بعد كل تعديل ويبلغ بالنتيجة." },
    rival:      { name: "فاحص المنافسين", emoji: "🥊", dept: "zewoo",       does: "بيتابع المناديب والمنافسين ويقارن أسعارهم." },
    dev:        { name: "تطوير الشركة",   emoji: "🧩", dept: "company-dev", does: "بيطوّر شكل المكتب وطريقة الشغل نفسها." },
    gapwatch:   { name: "راصد النواقص",   emoji: "🔭", dept: "company-dev", does: "بيدوّر على الناقص قبل ما نحتاجه." },
    ops:        { name: "أوبس",           emoji: "🗃️", dept: "main",        does: "بيسجل كل خطوة في كل مهمة، وبيحفظ جدول صلاحيات كل موظف." },
    review:     { name: "المراجع",        emoji: "🧾", dept: "main",        does: "بيراجع مخرجات كل الأقسام بسياق نضيف قبل ما توصل لعبدالله." }
  };
  const DEPT_MARK = { main: "ر", zewoo: "ت", "company-dev": "ط" };
  /* العلامة بتتولد من اسم القسم اللي في بيانات المكتب، عشان لو الاسم اتغيّر ما تحتاجش كود */
  function deptMark(dep) {
    if (!dep) return "•";
    if (DEPT_MARK[dep.id]) return DEPT_MARK[dep.id];
    const n = String(dep.name || "").replace(/^ال/, "").trim();
    return n[0] || "•";
  }
  const TONES = ["#b23a2e", "#2f6f9e", "#3f8f7a", "#8a4f7d", "#8f6b4a", "#4a6b8a", "#7a6a3f", "#9e5b2f", "#4f7a5a", "#6a5a8a"];
  function tone(id) {
    let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 997;
    return TONES[h % TONES.length];
  }
  const MARKS = { builder: "بن", content: "مح", monitor: "رق", researcher: "بح", analyst: "تح", teacher: "عل",
    coordinator: "نس", archivist: "أر", auditor: "دق", checker: "فح", rival: "من", dev: "تط", gapwatch: "نو" };
  const initial = (id, name) => MARKS[id] || (String(name || "").trim().replace(/^ال/, "")[0] || "•");
  function avStyle(id) { return `background:${tone(id)}1a;color:${tone(id)};border:1px solid ${tone(id)}33`; }
  const KIND = {
    start: { t: "بدأ", cls: "ok" }, progress: { t: "شغّال", cls: "ok" },
    done: { t: "خلص", cls: "" }, wait: { t: "مستني", cls: "wait" },
    blocked: { t: "متوقف", cls: "wait" }, idle: { t: "فضي", cls: "" },
    note: { t: "ملاحظة", cls: "" }, meeting: { t: "اجتماع", cls: "navy" }
  };
  const STALE_MIN = 30;
  const STALE_DATA_MIN = 360; // البانر بتاع الداتا: ٦ ساعات، مش ٣٠ دقيقة

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  /* أرقام لاتينية (0-9) مع كلام عربي: الرقم العربي ٥ شبه ٠ على الشاشات الصغيرة،
     وده لبّس أرقام الموظفين. اللغة والكلام عربي زي ما هما. */
  const arNum = n => Number(n || 0).toLocaleString("ar-EG-u-nu-latn");

  const INBOX = { threads: [], unread: 0, openThread: null, listTimer: null, threadTimer: null, lastMsgs: [], locked: false };

  const APP = {
    data: null, tab: "home", lastFetch: 0, fromCache: false, err: null,
    installEvt: null, sub: null, reg: null
  };

  /* ---------- وقت ---------- */
  function ago(iso) {
    const t = Date.parse(iso); if (!t) return "";
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "دلوقتي";
    if (m < 60) return `قبل ${arNum(m)} دقيقة`;
    const h = Math.round(m / 60);
    if (h < 24) return `قبل ${arNum(h)} ساعة`;
    const d = Math.round(h / 24);
    return `قبل ${arNum(d)} يوم`;
  }
  function clock(iso) {
    const t = Date.parse(iso); if (!t) return "—";
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" }).format(new Date(t));
  }
  function dayLabel(iso) {
    const t = Date.parse(iso); if (!t) return "";
    const d = new Date(t), now = new Date();
    const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (same(d, now)) return "النهاردة";
    if (same(d, y)) return "إمبارح";
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "long" }).format(d);
  }
  const isStale = iso => { const t = Date.parse(iso); return t ? (Date.now() - t) / 60000 > STALE_MIN : false; };
  const staleData = iso => { const t = Date.parse(iso); return t ? (Date.now() - t) / 60000 > STALE_DATA_MIN : false; };

  /* ---------- قراءة البيانات ---------- */
  async function loadData(force) {
    try {
      const r = await fetch("/api/data" + (force ? "?f=1" : ""), { cache: "no-store", credentials: "same-origin" });
      if (r.status === 401) { sessionLost(); return; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      if (!j || !j.state) throw new Error("بيانات ناقصة");
      APP.data = j; APP.lastFetch = Date.now(); APP.fromCache = !!j.from_snapshot; APP.err = null;
    } catch (e) {
      APP.err = e.message || "مش قادر أحمّل";
      if (!APP.data) {
        const c = await caches.match("/__data");
        if (c) { try { APP.data = await c.json(); APP.fromCache = true; APP.err = null; } catch (_) {} }
      }
    }
    render();
  }

  function sessionLost() {
    $("#main").innerHTML = `<div class="gate-msg"><h2>الجلسة انتهت</h2><p>افتح الصفحة تاني وأدخل كلمة السر.</p><button class="btn" onclick="location.href='/'">رجوع للبوابة</button></div>`;
  }

  /* ---------- الأسماء من الداتا (role_names / roles / departments) ---------- */
  function nameOf(id) {
    if (!id) return "";
    const st = (APP.data && APP.data.state) || {};
    const rn = (st.role_names || {})[id];
    if (rn) return rn;
    const r = (st.roles || {})[id];
    if (r && r.name) return r.name;
    if (ROLES[id] && ROLES[id].name) return ROLES[id].name;
    const bl = (APP.data && APP.data.backlog) || {};
    return (bl.agentNames || {})[id] || id;
  }
  function roleKnown(id) {
    if (!id) return false;
    const st = (APP.data && APP.data.state) || {};
    return !!((st.roles || {})[id] || (st.role_names || {})[id] || ROLES[id]);
  }
  /* المكتب بيكتب أحيانًا ids إنجليزي جوه نص التفصيل (زي «اجتماع مع: builder, content»).
     بنعرّبها وقت العرض بس، من غير ما نلمس الداتا نفسها. */
  function arDetail(t) {
    const txt = String(t || "");
    return txt.replace(/اجتماع مع:\s*([A-Za-z][A-Za-z0-9_-]*(?:\s*,\s*[A-Za-z][A-Za-z0-9_-]*)*)/g,
      (m, list) => "اجتماع مع: " + list.split(",").map(x => nameOf(x.trim()) || x.trim()).join("، "));
  }
  function deptOf(roleId) {
    const st = (APP.data && APP.data.state) || {};
    const deps = st.departments || [];
    const byMember = deps.find(d => d && ((d.members || []).includes(roleId) || d.head === roleId));
    if (byMember) return byMember;
    const rid = (ROLES[roleId] || {}).dept;
    return deps.find(d => d && d.id === rid) || null;
  }

  /* ---------- الحالة المشتقة ---------- */
  function roleView(id) {
    const st = (APP.data && APP.data.state) || {};
    /* الاسم دايمًا من داتا المكتب (role_names) — ROLES مجرد احتياطي للشكل */
    const base = ROLES[id] || {};
    const deptRec = deptOf(id);
    const info = {
      name: nameOf(id) || base.name || id,
      emoji: base.emoji || "•",
      dept: (deptRec && deptRec.id) || base.dept || "main",
      does: base.does || ""
    };
    const evs = (st.events || []).filter(e => e.role === id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const last = evs[evs.length - 1] || null;
    const dels = (st.deliverables || []).filter(d => d.by === id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const lastDel = dels[dels.length - 1] || null;
    let status = "idle";
    if (last) {
      if (last.kind === "start" || last.kind === "progress") status = "working";
      else if (last.kind === "wait" || last.kind === "blocked") status = "waiting";
    }
    const r = (st.roles && st.roles[id]) || {};
    return {
      id, name: info.name, emoji: info.emoji, dept: info.dept, does: r.does || info.does,
      status, last, lastDel, sched: r.schedule || null, detail: (last && last.detail) || r.detail || "",
      task: last ? last.task : "", progress: last && typeof last.progress === "number" ? last.progress : null,
      eta: last && last.eta_minutes != null ? last.eta_minutes : null, at: last ? last.at : null,
      events: evs, dels
    };
  }
  /* الأدوار اللي بتتعرض = اللي في داتا المكتب بالظبط (roles + role_names + أعضاء الأقسام).
     ROLES مجرد شكل احتياطي (إيموجي/وصف)، ومش مصدر أدوار: لو المكتب شال دور، لازم يختفي. */
  function allRoles() {
    const st = (APP.data && APP.data.state) || {};
    const ids = new Set();
    Object.keys(st.roles || {}).forEach(k => ids.add(k));
    (st.departments || []).forEach(d => {
      if (!d) return;
      (d.members || []).forEach(m => ids.add(m));
      if (d.head) ids.add(d.head);
    });
    Object.keys(st.role_names || {}).forEach(k => ids.add(k));
    if (!ids.size) Object.keys(ROLES).forEach(k => ids.add(k)); // مفيش داتا خالص → الشكل الاحتياطي
    return [...ids].map(roleView);
  }

  function openDecisions() {
    const md = (APP.data && APP.data.decisions) || "";
    const parts = md.split(/^## /m);
    const sec = parts.find(p => /^١\)/.test(p.trim())) || "";
    return sec.split("\n").filter(l => /^\s*-\s*\[\s*\]/.test(l)).map(l => {
      const clean = l.replace(/^\s*-\s*\[\s*\]\s*/, "").replace(/\*\*/g, "").trim();
      const bits = clean.split("—").map(s => s.trim()).filter(Boolean);
      return { title: bits[0] || clean, sub: bits.slice(1).join(" · "), full: clean };
    });
  }

  const STATUS_AR = { working: "شغال", waiting: "مستني", idle: "فاضي" };

  /* ---------- الرسم ---------- */
  function render() {
    const main = $("#main");
    if (!APP.data) {
      if (APP.err) {
        main.innerHTML = `<div class="empty"><div class="ic">📡</div><p>${esc(APP.err)}</p><button class="btn ghost" id="retry">جرّب تاني</button></div>`;
        const b = $("#retry"); if (b) b.onclick = () => { main.innerHTML = '<div class="skel-wrap"><div class="skel skel-hero"></div><div class="skel skel-row"></div></div>'; loadData(true); };
        return;
      }
      return;
    }
    const st = APP.data.state;
    const roles = allRoles();
    const working = roles.filter(r => r.status === "working");
    $("#sub").textContent = working.length
      ? `${arNum(working.length)} شغالين دلوقتي · ${ago(st.updated_at)}`
      : `مفيش حد شغال دلوقتي · ${ago(st.updated_at)}`;

    // بانر
    const banner = $("#banner");
    if (!navigator.onLine) { banner.hidden = false; banner.className = "banner off"; banner.innerHTML = "مفيش نت — بتشوف آخر نسخة محفوظة"; }
    else if (APP.fromCache || staleData(st.updated_at)) { banner.hidden = false; banner.className = "banner"; banner.innerHTML = `آخر تحديث ${ago(st.updated_at)} — البيانات ممكن تكون قديمة`; }
    else banner.hidden = true;

    const pending = openDecisions().length;
    if ("setAppBadge" in navigator) {
      try { pending > 0 ? navigator.setAppBadge(pending) : navigator.clearAppBadge(); } catch (_) {}
    }
    if (APP.tab === "home") renderHome(main, roles, working);
    else if (APP.tab === "team") renderTeam(main, roles);
    else if (APP.tab === "tasks") renderTasks(main);
    else if (APP.tab === "outputs") renderOutputs(main);
    else if (APP.tab === "reports") renderReports(main);
    else renderMeetings(main);
  }

  function faceChip(r) {
    return `<button class="face ${r.status}" data-role="${esc(r.id)}">
      <span class="av" style="${avStyle(r.id)};font-weight:800;font-size:19px">${initial(r.id, r.name)}<i class="ring"></i></span>
      <span class="nm">${esc(r.name)}</span>
    </button>`;
  }

  /* ---------------- تبويب المكتب: المكتب الأيزومترك ---------------- */
  /* وصف قصير لكل وظيفة، مشتق من does اللي فوق — بيتكتب تحت الاسم في فقاعة المكتب */
  const ROLE_SHORT = {
    builder: "كود ونشر", content: "إعلانات وصور", monitor: "مراقبة الأعطال", researcher: "بحث وأسعار",
    analyst: "تحليل الأرقام", teacher: "قواعد ودروس", coordinator: "توزيع الشغل", archivist: "تنظيم الملفات",
    auditor: "تدقيق القرارات", checker: "فحص الشغل", rival: "متابعة المنافسين", dev: "تطوير المكتب",
    gapwatch: "رصد النواقص", ops: "سجل وصلاحيات", review: "مراجعة المخرجات"
  };
  const HALL_FALLBACK = [
    { color: "#1f3754", soft: "#dbe4f1" },
    { color: "#b23a2e", soft: "#f7dcd7" },
    { color: "#3f6f57", soft: "#e5f0e9" }
  ];
  const IX = (x, y) => (x - y) * 0.866;
  const KY = 0.58;
  const IY = (x, y) => (x + y) * KY;
  const r1 = n => Math.round(n * 1000) / 1000;

  function shortOf(r) {
    if (ROLE_SHORT[r.id]) return ROLE_SHORT[r.id];
    const d = String(r.does || "").replace(/\.$/, "").trim();
    const first = d.split(/[،,]/)[0];
    return first.length > 24 ? first.slice(0, 24) : first;
  }
  function hallMeta(dep, i) {
    const m = DEPT_META[dep.id];
    if (m) return { color: m.color, soft: m.soft };
    return HALL_FALLBACK[i % HALL_FALLBACK.length];
  }
  function hallGrid(n) {
    if (n <= 2) return { c: 2, r: 1 };
    if (n <= 4) return { c: 2, r: 2 };
    if (n <= 6) return { c: 2, r: 3 };
    return { c: 3, r: Math.ceil(n / 3) };
  }

  /* مكتب واحد: كرسي + شخص قاعد + مكتب بشاشة — كله في مساحة الوحدة الأيزومترك */
  function deskSvg(cx, cy, color, working, num) {
    const dh = 0.30, dx = 0.30, dy = 0.19;
    const p = (x, y, z) => `${r1(IX(x, y))},${r1(IY(x, y) - (z || 0))}`;
    const top = [p(cx - dx, cy - dy, dh), p(cx + dx, cy - dy, dh), p(cx + dx, cy + dy, dh), p(cx - dx, cy + dy, dh)].join(" ");
    const frontR = [p(cx - dx, cy + dy, dh), p(cx + dx, cy + dy, dh), p(cx + dx, cy + dy, 0), p(cx - dx, cy + dy, 0)].join(" ");
    const frontL = [p(cx + dx, cy - dy, dh), p(cx + dx, cy + dy, dh), p(cx + dx, cy + dy, 0), p(cx + dx, cy - dy, 0)].join(" ");
    const shadow = `<ellipse cx="${r1(IX(cx, cy + 0.04))}" cy="${r1(IY(cx, cy + 0.04))}" rx="0.38" ry="0.18" fill="rgba(18,33,58,.10)"/>`;
    const chx = IX(cx - 0.02, cy - 0.50), chy = IY(cx - 0.02, cy - 0.50);
    const chair = `<ellipse cx="${r1(chx)}" cy="${r1(chy)}" rx="0.14" ry="0.07" fill="#c6b9a2"/>` +
      `<path d="M${r1(chx - 0.11)},${r1(chy - 0.02)} L${r1(chx + 0.11)},${r1(chy - 0.02)} L${r1(chx + 0.085)},${r1(chy - 0.15)} L${r1(chx - 0.085)},${r1(chy - 0.15)} Z" fill="#b3a58d"/>`;
    const hx = IX(cx - 0.02, cy - 0.40), hy = IY(cx - 0.02, cy - 0.40);
    const person = `<ellipse cx="${r1(hx)}" cy="${r1(hy - 0.16)}" rx="0.10" ry="0.085" fill="${color}"/>` +
      `<circle cx="${r1(hx)}" cy="${r1(hy - 0.30)}" r="0.058" fill="#e8b48a"/>`;
    const scx = IX(cx + 0.03, cy - 0.10), scy = IY(cx + 0.03, cy - 0.10) - dh;
    const mon = `<polygon points="${r1(scx - 0.115)},${r1(scy - 0.01)} ${r1(scx + 0.115)},${r1(scy - 0.01)} ${r1(scx + 0.115)},${r1(scy - 0.15)} ${r1(scx - 0.115)},${r1(scy - 0.15)}" fill="#2b3f5c"/>` +
      `<polygon points="${r1(scx - 0.095)},${r1(scy - 0.025)} ${r1(scx + 0.095)},${r1(scy - 0.025)} ${r1(scx + 0.095)},${r1(scy - 0.135)} ${r1(scx - 0.095)},${r1(scy - 0.135)}" fill="${working ? "#5aa2e0" : "#8c99a8"}"/>` +
      (working ? `<circle cx="${r1(scx)}" cy="${r1(scy - 0.08)}" r="0.022" fill="#dff0ff"/>` : "");
    const nx = IX(cx - 0.30, cy + 0.16), ny = IY(cx - 0.30, cy + 0.16) - dh + 0.02;
    const chip = `<circle cx="${r1(nx)}" cy="${r1(ny)}" r="0.088" fill="#fff" stroke="${color}" stroke-width=".018"/>` +
      `<text x="${r1(nx)}" y="${r1(ny + 0.036)}" font-size=".105" font-weight="700" text-anchor="middle" fill="${color}">${num}</text>`;
    return `<g class="dz">` + shadow + chair + person +
      `<polygon points="${frontR}" fill="#e3d7c1"/>` +
      `<polygon points="${frontL}" fill="#cdbfa5"/>` +
      `<polygon points="${top}" fill="#fdfaf4" stroke="#d5c8b0" stroke-width=".014"/>` +
      `<polygon points="${top}" fill="none" stroke="${color}" stroke-width=".02" opacity=".55"/>` + mon + chip + `</g>`;
  }

  function hallSvg(dep, members, color, soft) {
    const n = members.length || 1;
    const g = hallGrid(n);
    const C = g.c, R = g.r, wh = 0.95, slab = 0.30;
    const GS = 1.3;                      // مسافة الخلية: مساحة أكبر بين المكاتب
    const CW = (C - 1) * GS + 1, RH = (R - 1) * GS + 1;
    const padX = 0.62, padTop = n > 4 ? 1.5 : 0.5, padBottom = 0.42;
    let vbX = Math.min(IX(0, RH), IX(CW, 0)) - padX;
    let vbW = (CW + RH) * 0.866 + padX * 2;
    const MIN_W = 5.2;
    if (vbW < MIN_W) { vbX -= (MIN_W - vbW) / 2; vbW = MIN_W; }
    const vbY = -wh - padTop;
    const vbH = (CW + RH) * KY + wh + padTop + padBottom;
    const pt = (x, y, z) => `${r1(IX(x, y))},${r1(IY(x, y) - (z || 0))}`;
    let s = "";

    // أرضية القاعة + سماكة البلاطة
    const floor = [pt(0, 0), pt(CW, 0), pt(CW, RH), pt(0, RH)].join(" ");
    const edgeL = [pt(0, RH), pt(CW, RH), pt(CW, RH, -slab), pt(0, RH, -slab)].join(" ");
    const edgeR = [pt(CW, 0), pt(CW, RH), pt(CW, RH, -slab), pt(CW, 0, -slab)].join(" ");
    s += `<polygon points="${edgeL}" fill="${color}" opacity=".22"/>`;
    s += `<polygon points="${edgeR}" fill="${color}" opacity=".30"/>`;
    s += `<polygon points="${floor}" fill="${soft}" stroke="${color}" stroke-opacity=".35" stroke-width=".02"/>`;

    // شبكة خفيفة على الأرض
    let grid = "";
    for (let i = 1; i < C; i++) grid += `<line x1="${r1(IX(i * GS, 0))}" y1="${r1(IY(i * GS, 0))}" x2="${r1(IX(i * GS, RH))}" y2="${r1(IY(i * GS, RH))}"/>`;
    for (let j = 1; j < R; j++) grid += `<line x1="${r1(IX(0, j * GS))}" y1="${r1(IY(0, j * GS))}" x2="${r1(IX(CW, j * GS))}" y2="${r1(IY(CW, j * GS))}"/>`;
    s += `<g stroke="${color}" stroke-opacity=".13" stroke-width=".012">${grid}</g>`;

    // الحيطة الخلفية (الشمال والغرب)
    const wall1 = [pt(0, 0), pt(CW, 0), pt(CW, 0, wh), pt(0, 0, wh)].join(" ");
    const wall2 = [pt(0, 0), pt(0, RH), pt(0, RH, wh), pt(0, 0, wh)].join(" ");
    s += `<polygon points="${wall1}" fill="#f2ead9"/>`;
    s += `<polygon points="${wall2}" fill="#e5dac6"/>`;
    s += `<polyline points="${pt(0, 0, wh)} ${pt(CW, 0, wh)} ${pt(CW, 0)}" fill="none" stroke="#d9cdb8" stroke-width=".02"/>`;
    s += `<polyline points="${pt(0, 0, wh)} ${pt(0, RH, wh)} ${pt(0, RH)}" fill="none" stroke="#d9cdb8" stroke-width=".02"/>`;
    s += `<polygon points="${[pt(0, 0, wh), pt(CW, 0, wh), pt(0, RH, wh)].join(" ")}" fill="none"/>`;

    // شريط ذهبي على الحيطة + لوحة القسم
    s += `<line x1="${r1(IX(0.15, 0.02))}" y1="${r1(IY(0.15, 0.02) - wh + 0.16)}" x2="${r1(IX(CW - 0.15, 0.02))}" y2="${r1(IY(CW - 0.15, 0.02) - wh + 0.16)}" stroke="#d9a441" stroke-width=".03" stroke-linecap="round" opacity=".75"/>`;

    // نبات في الركن
    const px = IX(0.22, RH - 0.22), py = IY(0.22, RH - 0.22);
    s += `<ellipse cx="${r1(px)}" cy="${r1(py)}" rx="0.09" ry="0.05" fill="#b98f5e"/>`;
    s += `<ellipse cx="${r1(px)}" cy="${r1(py - 0.1)}" rx="0.11" ry="0.1" fill="#3f6f57" opacity=".85"/>`;
    s += `<ellipse cx="${r1(px - 0.05)}" cy="${r1(py - 0.16)}" rx="0.07" ry="0.07" fill="#4c856a" opacity=".8"/>`;

    // إضاءة من السقف + ظل تحت البلاطة
    const gid = "hl-" + Math.round(Math.abs(IX(CW, RH)) * 1000);
    s += `<defs><radialGradient id="${gid}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity=".55"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient></defs>`;
    s += `<ellipse cx="${r1(IX(CW / 2, RH / 2))}" cy="${r1(IY(CW / 2, RH / 2))}" rx="${r1((CW + RH) * 0.30)}" ry="${r1((CW + RH) * 0.17)}" fill="url(#${gid})"/>`;

    // المكاتب
    members.forEach((r, i) => {
      const gx = i % C, gy = Math.floor(i / C);
      const cx = gx * GS + 0.5, cy = gy * GS + 0.5;
      const working = r.status === "working";
      s += `<g class="desk-hit" data-role="${esc(r.id)}" style="cursor:pointer">
        <polygon points="${[pt(cx - 0.46, cy - 0.46), pt(cx + 0.46, cy - 0.46), pt(cx + 0.46, cy + 0.46), pt(cx - 0.46, cy + 0.46)].join(" ")}" fill="rgba(255,255,255,0)"/>
        ${deskSvg(cx, cy, color, working, i + 1)}
      </g>`;
    });

    const vb = `${r1(vbX)} ${r1(vbY)} ${r1(vbW)} ${r1(vbH)}`;
    return {
      vb, vbX, vbY, vbW, vbH,
      svg: `<svg class="hall-svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${s}</svg>`,
      anchors: members.map((r, i) => {
        const gx = i % C, gy = Math.floor(i / C);
        return { id: r.id, x: IX(gx * GS + 0.5, gy * GS + 0.5), y: IY(gx * GS + 0.5, gy * GS + 0.5) - 0.60,
          off: gx === 0 ? -15 : (gx === C - 1 ? 15 : 0) };
      })
    };
  }

  window.addEventListener("resize", () => {
    clearTimeout(layoutOffice._t);
    layoutOffice._t = setTimeout(layoutOffice, 120);
  });

  function buildingBlock(halls) {
    const rows = halls.slice().sort((a, b) => (b.floor - a.floor));
    if (!rows.length) return "";
    const total = rows.reduce((n, r) => n + r.members.length, 0);
    const body = rows.map(r => `<button class="bf${r.dep.id === APP.hall ? " is-active" : ""}" data-hall="${esc(r.dep.id)}" style="--dc:${r.meta.color};--dc-soft:${r.meta.soft}">
        <span class="bf-fl">${arNum(r.floor + 1)}</span>
        <span class="bf-nm">${esc(r.dep.name)}</span>
        <span class="bf-n"><b>${arNum(r.members.length)}</b> موظف</span>
      </button>`).join("");
    return `<div class="bld"><div class="bld-head"><span>المبنى</span><em>${arNum(rows.length)} أدوار · ${arNum(total)} موظف في ${arNum(rows.length)} أقسام · دوس على الدور تنقلك لقاعته</em></div>${body}</div>`;
  }

  function hallMarkup(h, selected) {
    const dep = h.dep, meta = h.meta, members = h.members;
    const scene = hallSvg(dep, members, meta.color, meta.soft);
    const busy = members.filter(r => r.status === "working").length;
    return `<section class="hall" data-dept="${esc(dep.id)}" style="--dc:${meta.color};--dc-soft:${meta.soft}">
      <button class="hall-plaque" data-dept="${esc(dep.id)}" aria-label="${esc(dep.name)}">
        <span class="hp-mark">${esc(deptMark(dep))}</span>
        <span class="hp-name">${esc(dep.name)}</span>
        ${busy ? `<span class="hp-live"></span>` : ""}
        <span class="hp-count">${arNum(members.length)} موظف</span>
      </button>
      <div class="hall-stage" data-vb="${scene.vb}">
        ${scene.svg}
        <div class="pills">${scene.anchors.map(a => {
      const r = members.find(x => x.id === a.id);
      const cls = r.status === "working" ? "is-working" : r.status === "waiting" ? "is-waiting" : "";
      return `<button class="dpill ${cls}" data-role="${esc(r.id)}" data-x="${r1(a.x)}" data-y="${r1(a.y)}" data-off="${a.off || 0}" aria-label="${esc(r.name)}">
          <i class="pd"></i>
          <span class="pn">${esc(r.name)}</span>
          <span class="pr">${esc(shortOf(r))}</span>
        </button>`;
    }).join("")}</div>
      </div>
    </section>`;
  }

  function officeScene(roles, depts, dels) {
    const working = roles.filter(r => r.status === "working").length;
    let h = `<section class="sec"><div class="numstrip">
      <div class="ns"><b>${arNum(roles.length)}</b><span>موظف</span></div>
      <div class="ns"><b>${arNum(depts.length)}</b><span>أقسام</span></div>
      <div class="ns"><b>${arNum(working)}</b><span>شغالين</span></div>
      <div class="ns"><b>${arNum(dels)}</b><span>مخرج</span></div>
    </div>`;

    const halls = depts.map((dep, i) => ({
      dep, meta: hallMeta(dep, i),
      floor: (dep.floors && dep.floors.length ? dep.floors[0] : i),
      members: roles.filter(r => r.dept === dep.id)
    })).filter(x => x.members.length);
    if (!halls.length) return h + `</section>`;
    if (!APP.hall || !halls.some(x => x.dep.id === APP.hall)) {
      const busy = halls.find(x => x.members.some(r => r.status === "working")) || halls[0];
      APP.hall = busy.dep.id;
    }
    const sel = halls.find(x => x.dep.id === APP.hall);

    h += buildingBlock(halls);
    h += `<div class="office">`;
    h += hallMarkup(sel, true);
    const others = halls.filter(x => x !== sel);
    if (others.length) {
      h += `<div class="halls-mini">${others.map(x => `
        <button class="hall-mini" data-hall="${esc(x.dep.id)}" style="--dc:${x.meta.color};--dc-soft:${x.meta.soft}">
          <span class="hm-dot"></span>
          <span class="hm-nm">${esc(x.dep.name)}</span>
          <span class="hm-n">${arNum(x.members.length)} موظف</span>
          <span class="hm-go">افتح</span>
        </button>`).join("")}</div>`;
    }
    h += `</div>`;
    h += `<p class="hall-hint">دوس على أي مكتب تشوف كارته من غير ما تسيب المكتب</p></section>`;
    return h;
  }

  /* توزيع الفقاعات فوق المكاتب: أول مكان فاضي حوالين المكتب */
  function layoutOffice() {
    document.querySelectorAll(".hall-stage").forEach(stage => {
      const vb = (stage.dataset.vb || "").split(" ").map(Number);
      if (vb.length !== 4 || !vb[2]) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width) return;
      const k = rect.width / vb[2];
      const pills = Array.from(stage.querySelectorAll(".dpill"));
      pills.forEach(p => { p.style.opacity = "0"; });
      const placed = [];
      const free = (l, t, w, hh) => !placed.some(q =>
        !(l + w + 3 < q.left || l > q.left + q.w + 3 || t + hh + 2 < q.top || t > q.top + q.h + 2));
      pills.sort((a, b) => Number(a.dataset.y) - Number(b.dataset.y) || Number(a.dataset.x) - Number(b.dataset.x));
      pills.forEach(p => {
        const ax = (Number(p.dataset.x) - vb[0]) * k;
        const ay = (Number(p.dataset.y) - vb[1]) * k;
        const w = p.offsetWidth || 66, hh = p.offsetHeight || 24;
        const maxL = Math.max(2, rect.width - w - 2);
        const clamp = l => Math.min(Math.max(2, l), maxL);
        const base = ay - hh;
        const cands = [];
        for (const dy of [0, 6, 12, 20]) {
          for (const dx of [0, 16, -16, 32, -32, 48, -48, 64, -64, 80, -80]) cands.push([dx, dy]);
        }
        for (const dy of [30, 40, 52]) for (const dx of [0, 14, -14, 28, -28]) cands.push([dx, dy]);
        let pick = null;
        for (const [dx, dy] of cands) {
          const l = clamp(ax - w / 2 + (Number(p.dataset.off) || 0) + dx);
          const t = Math.max(1, base - dy);
          if (free(l, t, w, hh)) { pick = { l, t }; break; }
        }
        if (!pick) {
          let t = base, l = clamp(ax - w / 2);
          for (let guard = 0; guard < 20; guard++) {
            const hit = placed.find(q => !(l + w + 3 < q.left || l > q.left + q.w + 3 || t + hh + 2 < q.top || t > q.top + q.h + 2));
            if (!hit) break;
            t = hit.top - hh - 3;
          }
          pick = { l, t: Math.max(1, t) };
        }
        p.style.left = Math.round(pick.l) + "px";
        p.style.top = Math.round(pick.t) + "px";
        p.style.opacity = "1";
        placed.push({ left: pick.l, top: pick.t, w, h: hh });
      });
    });
  }

  window.addEventListener("resize", () => {
    clearTimeout(layoutOffice._t);
    layoutOffice._t = setTimeout(layoutOffice, 120);
  });

  function renderHome(main, roles, working) {
    const st = APP.data.state;
    const decs = openDecisions();
    const depts = st.departments || [];
    const res = st.resources || [];
    const dels = (st.deliverables || []).slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 4);

    const busy = (working.length ? working : roles.filter(r => r.last).slice(0, 4));
    let h = "";

    h += `<div class="freshness" id="freshness"><span>آخر تحديث ${clock(st.updated_at)} · ${ago(st.updated_at)}</span><button id="refresh-now">تحديث</button></div>`;
    h += officeScene(roles, depts, (st.deliverables || []).length);

    h += `<section class="sec">
      <div class="sec-head"><h2>الشغل الحالي</h2><span class="count">${arNum(working.length)} من ${arNum(roles.length)}</span></div>`;
    if (!busy.length) h += `<div class="card"><p style="font-size:13px;color:var(--muted)">مفيش حد شغال دلوقتي.</p></div>`;
    busy.slice(0, 6).forEach(r => {
      const pct = r.progress == null ? null : Math.max(0, Math.min(100, r.progress));
      h += `<article class="card tap agent-card" data-role="${esc(r.id)}">
        <div class="av" style="${avStyle(r.id)};font-weight:800;font-size:18px">${initial(r.id, r.name)}</div>
        <div class="body">
          <div class="row1"><span class="nm">${esc(r.name)}</span>
            <span class="pill ${r.status === "working" ? "ok" : r.status === "waiting" ? "wait" : ""}"><i class="dot"></i>${STATUS_AR[r.status] || r.status}</span>
          </div>
          ${r.task ? `<div class="task">${esc(r.task)}</div>` : ""}
          ${r.detail ? `<div class="meta">${esc(arDetail(r.detail))}</div>` : ""}
          <div class="meta">
            ${r.at ? `<span>${ago(r.at)}</span>` : ""}
            ${r.eta != null && r.status === "working" ? `<span>· باقي ${arNum(r.eta)} دقيقة</span>` : ""}
            ${pct != null ? `<span>· ${arNum(pct)}٪</span>` : ""}
          </div>
          ${pct != null ? `<div class="bar-track"><div class="bar-fill ${r.status === "working" ? "ok" : ""}" style="width:${pct}%"></div></div>` : ""}
        </div>
      </article>`;
    });
    h += `</section>`;

    if (decs.length) {
      h += `<section class="sec">
        <div class="sec-head"><h2>محتاج قرارك</h2><span class="count">${arNum(decs.length)}</span></div>
        <div class="card">${decs.map((d, i) => `<div class="dec-item" data-dec="${i}"><span class="dec-num">${arNum(i + 1)}</span><div><div class="dec-t">${esc(d.title)}</div>${d.sub ? `<div class="dec-s">${esc(d.sub)}</div>` : ""}</div></div>`).join("")}</div>
      </section>`;
    }


    if (dels.length) {
      h += `<section class="sec"><div class="sec-head"><h2>آخر المخرجات</h2><span class="count">الكل</span></div>`;
      dels.forEach(d => { h += outCard(d); });
      h += `</section>`;
    }

    if (res.length) {
      h += `<section class="sec"><div class="sec-head"><h2>الموارد المجانية</h2><span class="count">${esc(st.resources_at || "")}</span></div><div class="card">`;
      res.forEach(r => {
        h += `<div class="res"><div style="min-width:0;flex:1"><div class="nm">${esc(r.name)}</div>${r.note ? `<div class="note">${esc(r.note)}</div>` : ""}</div><div class="used">${esc(r.used || "")}</div></div>`;
      });
      h += `</div></section>`;
    }
    main.innerHTML = h;
    wire(main);
    layoutOffice();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => layoutOffice());
    setTimeout(layoutOffice, 350);
  }

  function outCard(d) {
    const named = nameOf(d.by) || (d.byName && d.byName !== "غير معروف" ? d.byName : "");
    const link = d.link ? `<a class="go" href="${esc(d.link)}" target="_blank" rel="noopener" aria-label="افتح">↗</a>` : "";
    return `<article class="out"><div class="body"><div class="t">${esc(d.title || "")}</div>
      <div class="m">${named ? `<span class="pill navy">${esc(named)}</span>` : ""}<span>${dayLabel(d.at)} ${clock(d.at)}</span></div></div>${link}</article>`;
  }

  /* ---------------- تبويب الفريق: هيكل الشركة ---------------- */
  const COMPANY = { name: "سليم جروب", chief: "عبدالله", chiefRole: "رئيس الشركة" };
  const DEPT_META = {
    main:          { color: "#1f3754", soft: "#e9eef5", line: "rgba(31,55,84,.20)",  fn: "إدارة الشركة والبحث والمراقبة" },
    zewoo:         { color: "#b23a2e", soft: "#fbeae7", line: "rgba(178,58,46,.20)", fn: "بناء وتشغيل تطبيق التوصيل" },
    "company-dev": { color: "#3f6f57", soft: "#e8f2ec", line: "rgba(63,111,87,.20)",  fn: "تطوير طريقة الشغل والقواعد" }
  };

  /* علامة ثابتة لكل موظف: رمز دوره مرسوم، مش حرف ولا إيموجي */
  const ROLE_ICON = {
    builder:    '<path d="M9 8 5 12l4 4"/><path d="M15 8l4 4-4 4"/>',
    content:    '<rect x="3" y="7" width="12" height="10" rx="2.2"/><path d="M15 11.2 21 8v8l-6-3.2z"/>',
    monitor:    '<path d="M2.5 12h3.5l2-4.5 3 9 2.2-4.5H21.5"/>',
    researcher: '<circle cx="11" cy="11" r="6"/><path d="M15.6 15.6 21 21"/>',
    analyst:    '<path d="M4.5 19v-5.5M10 19V6M15.5 19v-8.5"/><path d="M3 21h18"/>',
    teacher:    '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H20v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 5.5v15"/>',
    coordinator:'<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M12 7.2v4.4M10.4 12 6.6 16.2M13.6 12l3.8 4.2"/>',
    archivist:  '<rect x="3" y="4" width="18" height="4" rx="1.2"/><path d="M5 8v11.2A1.8 1.8 0 0 0 6.8 21h10.4A1.8 1.8 0 0 0 19 19.2V8"/><path d="M10 12.5h4"/>',
    auditor:    '<path d="M12 3l7.5 3v6c0 4.2-3.1 7.3-7.5 9-4.4-1.7-7.5-4.8-7.5-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    checker:    '<path d="M9 3h6"/><path d="M10 3v6.2L5.2 18.8A2 2 0 0 0 7 22h10a2 2 0 0 0 1.8-3.2L14 9.2V3"/><path d="M8 15.5h8"/>',
    rival:      '<path d="M6.5 21V3.6"/><path d="M6.5 4.6h10.2l-2.1 3.9 2.1 3.9H6.5"/>',
    dev:        '<circle cx="12" cy="12" r="3.1"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
    ops:        '<rect x="3.5" y="5" width="17" height="4" rx="1.2"/><path d="M5.5 9v9.5A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5V9"/><path d="M10 13h4"/>',
    review:     '<path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M13.5 3.5V8H18"/><path d="M8.5 13.5l1.6 1.6 3-3.2"/>',
    gapwatch:   '<circle cx="12" cy="12" r="8.4"/><path d="M12 3.6v2.2M12 18.2v2.2M3.6 12h2.2M18.2 12h2.2"/><circle cx="14.8" cy="9.2" r="2.3"/>'
  };
  function roleIcon(id) {
    const body = ROLE_ICON[id] || '<circle cx="12" cy="12" r="3"/>';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }
  const DEPT_ICON = {
    main: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V8.5L12 4l8 4.5V21"/><path d="M9.5 21v-6h5v6"/></svg>`,
    zewoo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5h11v8H3z"/><path d="M14 10.5h3.6L21 14v1.5h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>`,
    "company-dev": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M18.4 5.6l-1.9 1.9M7.5 16.5l-1.9 1.9"/></svg>`
  };
  function deptIcon(dep) {
    if (!dep) return DEPT_ICON.main;
    const name = String(dep.name || "");
    if (dep.id === "main") return DEPT_ICON.main;
    if (/تطوير/.test(name)) return DEPT_ICON["company-dev"];
    return DEPT_ICON[dep.id] || DEPT_ICON["company-dev"];
  }
  /* رؤساء الأقسام من بيانات المكتب. القسم الرئيسي لسه من غير رئيس متحدد:
     البيانات بتحط المنسّق رئيس عليه، والمنسّق مش بيدير حد — فمكانه متساب. */
  function headIdOf(dep) {
    if (!dep || dep.id === "main") return null;
    const hid = dep.head;
    return hid && roleKnown(hid) ? hid : null;
  }
  function chiefOf(roleId) {
    const st = (APP.data && APP.data.state) || {};
    const dep = deptOf(roleId);
    if (!dep) return COMPANY.chief + " · " + COMPANY.chiefRole;
    const headId = headIdOf(dep);
    if (!headId) return COMPANY.chief + " · " + COMPANY.chiefRole;
    if (headId === roleId) return COMPANY.chief + " · " + COMPANY.chiefRole;
    return nameOf(headId) + " · رئيس " + dep.name;
  }
  function openTaskOf(roleId) {
    const bl = (APP.data && APP.data.backlog) || {};
    const agents = bl.agents || {}, queues = bl.queues || {};
    for (const a of Object.keys(agents)) {
      if (agents[a] !== roleId) continue;
      const q = (queues[a] || []).filter(t => t && t.status !== "done");
      if (q.length) return q[0];
    }
    return null;
  }
  function freshOf(r) { return !!r.at && !isStale(r.at); }
  function empState(r, task) {
    if (!r.events.length && !r.dels.length && !task) return { k: "coming", label: "قادم", cls: "" };
    if (r.status === "working" && freshOf(r)) return { k: "working", label: "شغال", cls: "ok" };
    if (r.status === "waiting" && freshOf(r)) return { k: "waiting", label: "مستني", cls: "wait" };
    if (task) return { k: "busy", label: "ماسك مهمة", cls: "navy" };
    return { k: "idle", label: "متاح", cls: "" };
  }
  function schedLine(r) {
    const s = r.sched;
    if (!s || !s.next_wake) return "";
    const t = Date.parse(s.next_wake);
    if (!t) return "";
    if (t < Date.now()) return "الدورة جاية في ميعادها";
    return "الدورة الجاية " + clock(s.next_wake);
  }
  function empCard(r, isHead, deptColor, teamSize) {
    const task = openTaskOf(r.id);
    const st = empState(r, task);
    const work = task ? `<div class="emp-work"><b>ماسك:</b> ${esc(task.title)}</div>`
      : r.lastDel ? `<div class="emp-work"><b>آخر شغل:</b> ${esc(r.lastDel.title || "")}</div>`
      : `<div class="emp-work is-empty">لسه مامسكش شغل</div>`;
    const bits = [];
    if (isHead && teamSize) bits.push(`بيتابع ${arNum(teamSize)} موظفين`);
    if (r.lastDel) bits.push(`آخر مخرج ${ago(r.lastDel.at)}`);
    else bits.push("مفيش مخرج لسه");
    const sc = schedLine(r);
    if (sc) bits.push(sc);
    return `<article class="emp${isHead ? " emp-head" : ""}" data-role="${esc(r.id)}" style="--dc:${deptColor}">
      <span class="emp-badge"><span class="emp-ic">${roleIcon(r.id)}</span><i class="emp-dot ${st.k}"></i></span>
      <div class="emp-main">
        <div class="emp-row">
          <span class="emp-name">${esc(r.name)}</span>
          ${isHead ? `<span class="ribbon">رئيس القسم</span>` : ""}
          <span class="chip ${st.cls}"><i class="dot"></i>${st.label}</span>
        </div>
        <div class="emp-role">${esc(r.does || "")}</div>
        ${work}
        <div class="emp-meta">${bits.map(esc).join(" · ")}</div>
      </div>
    </article>`;
  }

  function renderTeam(main, roles) {
    const st = APP.data.state;
    const deps = (st.departments || []).filter(d => d && d.name);
    const working = roles.filter(r => r.status === "working").length;
    const dels = (st.deliverables || []).length;

    let h = `<section class="org-hero">
      <div class="org-hero-top"><span class="org-eyebrow">الهيكل التنظيمي</span>
        <span class="org-live"><i></i>${arNum(working)} شغالين</span></div>
      <h2 class="org-name">${esc(COMPANY.name)}</h2>
      <div class="org-metrics">
        <div class="om"><b>${arNum(roles.length)}</b><span>موظف</span></div>
        <div class="om"><b>${arNum(deps.length)}</b><span>أقسام</span></div>
        <div class="om"><b>${arNum(dels)}</b><span>مخرج</span></div>
      </div>
    </section>`;

    h += `<div class="org-chief">
      <span class="chief-badge">${esc(COMPANY.chief.slice(0, 1))}</span>
      <div class="chief-txt"><div class="chief-name">${esc(COMPANY.chief)}</div><div class="chief-role">${esc(COMPANY.chiefRole)}</div></div>
      <span class="chip gold">المالك</span>
    </div>`;

    h += `<div class="org-depts">`;
    deps.forEach(dep => {
      const PALETTE = [DEPT_META.main, DEPT_META.zewoo, DEPT_META["company-dev"]];
      const meta = DEPT_META[dep.id] || PALETTE[Math.abs(String(dep.id).split("").reduce((a, c) => a + c.charCodeAt(0), 0)) % PALETTE.length];
      const list = roles.filter(r => r.dept === dep.id);
      if (!list.length) return;
      const headId = headIdOf(dep);
      const members = headId ? list.filter(r => r.id !== headId) : list;
      const headRole = headId ? list.find(r => r.id === headId) : null;
      const busy = list.filter(r => empState(r, openTaskOf(r.id)).k === "working").length;
      h += `<section class="dept" data-dept="${esc(dep.id)}" style="--dc:${meta.color};--dc-soft:${meta.soft};--dc-line:${meta.line}">
        <header class="dept-top">
          <span class="dept-mark">${deptIcon(dep)}</span>
          <div class="dept-id"><h3>${esc(dep.name)}</h3><p>${esc(meta.fn)}</p></div>
          <span class="dept-count">${arNum(list.length)} موظفين</span>
        </header>
        <div class="dept-now">${busy ? `<b>${arNum(busy)} شغالين</b> · ` : ""}${esc(dep.now || "شغال على شغل القسم.")}</div>`;
      if (headRole) {
        h += empCard(headRole, true, meta.color, members.length);
      } else {
        /* القسم الرئيسي تابع لرئيس الشركة نفسه */
        h += `<div class="emp emp-head emp-chief" style="--dc:${meta.color}">
          <span class="emp-badge chief"><span class="emp-ic">${esc(COMPANY.chief.slice(0, 1))}</span></span>
          <div class="emp-main">
            <div class="emp-row"><span class="emp-name">${esc(COMPANY.chief)}</span><span class="ribbon">رئيس القسم</span></div>
            <div class="emp-role">رئيس الشركة · القسم الرئيسي تابع له مباشرة</div>
            <div class="emp-meta">بيتبع ${arNum(list.length)} موظفين</div>
          </div></div>`;
      }
      h += `<div class="emp-list">${members.map(r => empCard(r, false, meta.color)).join("")}</div>
      </section>`;
    });
    h += `</div>`;

    main.innerHTML = h || `<div class="empty"><div class="ic">👥</div><p>مفيش فريق لسه.</p></div>`;
    wire(main);
  }

  function renderOutputs(main) {
    const dels = (APP.data.state.deliverables || []).slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    if (!dels.length) { main.innerHTML = `<div class="empty"><div class="ic">📄</div><p>مفيش مخرجات لسه.</p></div>`; return; }
    let h = "", cur = "";
    dels.slice(0, 80).forEach(d => {
      const day = dayLabel(d.at);
      if (day !== cur) { h += `<div class="out-day">${esc(day)}</div>`; cur = day; }
      h += outCard(d);
    });
    main.innerHTML = h;
  }

  function renderMeetings(main) {
    const evs = (APP.data.state.events || []).slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    if (!evs.length) { main.innerHTML = `<div class="empty"><div class="ic">🗣️</div><p>مفيش كلام لسه.</p></div>`; return; }
    let h = `<section class="sec"><div class="card" style="padding:6px 14px">`;
    evs.slice(0, 60).forEach(e => {
      const info = { name: nameOf(e.role) || e.role, emoji: (ROLES[e.role] || {}).emoji || "•" };
      const k = KIND[e.kind] || { t: e.kind, cls: "" };
      h += `<div class="ev ${esc(e.kind)}"><div class="dotcol"><i></i></div><div class="body">
        <div class="l1"><span class="who" style="color:${tone(e.role)}">${esc(info.name)}</span><span class="pill ${k.cls}">${esc(k.t)}</span><span class="when">${dayLabel(e.at)} ${clock(e.at)}</span></div>
        ${e.task ? `<div class="txt">${esc(e.task)}</div>` : ""}
        ${e.detail ? `<div class="d">${esc(arDetail(e.detail))}</div>` : ""}
      </div></div>`;
    });
    h += `</div></section>`;
    main.innerHTML = h;
  }

  /* ---------- الشيت ---------- */
  function openSheet(html) {
    const sh = $("#sheet"), bd = $("#backdrop"), body = $("#sheet-body");
    body.innerHTML = html; sh.hidden = false; bd.hidden = false; sh.setAttribute("aria-hidden", "false");
    body.scrollTop = 0;
    document.body.style.overflow = "hidden";
  }
  function closeSheet() {
    const sh = $("#sheet"), bd = $("#backdrop");
    sh.hidden = true; bd.hidden = true; sh.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function roleSheet(id) {
    const r = roleView(id);
    const holding = openTaskOf(id);
    const dept = (APP.data.state.departments || []).find(d => d.id === r.dept);
    const evs = r.events.slice().reverse().slice(0, 8);
    const dels = r.dels.slice().reverse().slice(0, 5);
    let h = `<div class="sh-head"><div class="av" style="${avStyle(r.id)};font-weight:800;font-size:20px">${initial(r.id, r.name)}</div>
      <div style="min-width:0"><h2>${esc(r.name)}</h2><p>${esc(dept ? dept.name : "")} · ${esc(r.does)}</p></div></div>`;
    h += `<div class="sh-row"><span class="k">يتبع</span><span class="v">${esc(chiefOf(id))}</span></div>`;
    h += `<div class="sh-row"><span class="k">الحالة</span><span class="v"><span class="pill ${r.status === "working" ? "ok" : r.status === "waiting" ? "wait" : ""}">${STATUS_AR[r.status] || r.status}</span></span></div>`;
    if (r.task) h += `<div class="sh-row"><span class="k">الشغل الحالي</span><span class="v">${esc(r.task)}</span></div>`;
    if (holding) h += `<div class="sh-row"><span class="k">ماسك</span><span class="v">${esc(holding.title || "")}</span></div>`;
    if (r.detail) h += `<div class="sh-row"><span class="k">آخر تفصيل</span><span class="v">${esc(arDetail(r.detail))}</span></div>`;
    if (r.at) h += `<div class="sh-row"><span class="k">آخر تحديث</span><span class="v">${ago(r.at)}</span></div>`;
    if (r.lastDel) h += `<div class="sh-row"><span class="k">آخر مخرج</span><span class="v">${esc(r.lastDel.title || "")} · ${ago(r.lastDel.at)}</span></div>`;
    if (r.sched) {
      h += `<div class="sh-sec">الدورات</div>`;
      if (r.sched.cadence) h += `<div class="sh-row"><span class="k">كل قد إيه</span><span class="v">${esc(r.sched.cadence)}</span></div>`;
      if (r.sched.next_wake) h += `<div class="sh-row"><span class="k">الدورة الجاية</span><span class="v">${clock(r.sched.next_wake)} · ${ago(r.sched.next_wake).replace("قبل ", "بعد ").replace("دلوقتي", "دلوقتي")}</span></div>`;
      if (r.sched.agent) h += `<div class="sh-row"><span class="k">الوكيل</span><span class="v">${esc(r.sched.agent)}</span></div>`;
    }
    h += `<button class="btn gold" id="chat-open">كلّمه</button>`;
    if (evs.length) {
      h += `<div class="sh-sec">آخر اللي حصل</div>`;
      evs.forEach(e => {
        const k = KIND[e.kind] || { t: e.kind, cls: "" };
        h += `<div class="ev ${esc(e.kind)}"><div class="dotcol"><i></i></div><div class="body">
          <div class="l1"><span class="pill ${k.cls}">${esc(k.t)}</span><span class="when">${dayLabel(e.at)} ${clock(e.at)}</span></div>
          ${e.task ? `<div class="txt">${esc(e.task)}</div>` : ""}${e.detail ? `<div class="d">${esc(arDetail(e.detail))}</div>` : ""}</div></div>`;
      });
    }
    if (dels.length) {
      h += `<div class="sh-sec">مخرجاته</div>`;
      dels.forEach(d => { h += `<div class="sh-row"><span class="k" style="max-width:64%">${esc(d.title || "")}</span><span class="v">${d.link ? `<a href="${esc(d.link)}" target="_blank" rel="noopener">افتح ↗</a>` : clock(d.at)}</span></div>`; });
    }
    openSheet(h);
    const chatBtn = $("#chat-open");
    if (chatBtn) chatBtn.onclick = () => {
      const aid = agentOfRole(id);
      if (aid) openChat(aid);
      else toast("مفيش وكيل مربوط بالدور ده لسه");
    };
  }

  /* عناوين المهام اللي جاية إنجليزي في بيانات المكتب — بنعرض العربي وسايبين الإنجليزي في البيانات */
  const TASK_AR = {
    "source-audit-week1": "تدقيق مصادر الأسبوع الأول",
    "one-command-checks": "الفحوص بأمر واحد",
    "register-restructure-verify": "التحقق من إعادة ترتيب السجل",
    "dev-barriers-2026-12-21": "عوائق التطوير — ٢١ ديسمبر",
    "dev-defect-ledger-2026-12-21": "سجل عيوب التطوير — ٢١ ديسمبر",
    "night-loop-gap-20261222": "نواقص الحلقة الليلية — ٢٢ ديسمبر",
    "dev-post-pipeline-v4": "خط إنتاج البوستات — النسخة الرابعة",
    "facebook-compare-60-with-live-65-plan": "مقارنة باقة ٦٠ بوست بخطة الشهر الأول (٦٥)",
    "content-one-page-post-checklist": "تشيك ليست صفحة واحدة لتنظيم ومراجعة البوستات",
    "content-night-audit-rules": "قواعد التدقيق الليلي للمحتوى",
    "video-preproduction-checklist-only": "تشيك ليست التحضير قبل التصوير",
    "role-encouragement-copy-and-tests": "رسايل تحفيز لكل دور ومعايير اختبارها"
  };
  const arTaskTitle = t => {
    const ar = TASK_AR[t.id];
    if (ar) return ar;
    const title = String(t.title || t.id || "");
    const arabic = (title.match(/[\u0600-\u06FF]/g) || []).length;
    if (arabic >= 3) return title;
    return title; // مفيش ترجمة معروفة، بنسيب اللي في البيانات
  };

  /* ---------------- المهام ---------------- */
  const TASK_STATE = {
    done:    { t: "خلص",   cls: "ok" },
    working: { t: "شغال",  cls: "ok" },
    stalled: { t: "واقف",  cls: "wait" },
    todo:    { t: "لسه",   cls: "" }
  };
  function buildTasks() {
    const st = APP.data.state || {};
    const bl = APP.data.backlog || {};
    const issues = APP.data.issues || [];
    const evs = (st.events || []).slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const lastEv = rid => evs.filter(e => e.role === rid).pop();
    const issueByTask = {};
    issues.forEach(i => {
      const p = String(i.title || "").split("|").map(x => x.trim());
      if (p.length < 2) return;
      const id = p[1];
      const at = p[3] || i.created_at;
      if (!id) return;
      if (!issueByTask[id] || Date.parse(at) > Date.parse(issueByTask[id].at || 0)) issueByTask[id] = { at, link: p[2] || "" };
    });
    const out = [];
    Object.entries(bl.queues || {}).forEach(([aid, items]) => {
      const rid = (bl.agents || {})[aid];
      const ev = rid ? lastEv(rid) : null;
      const agent = nameOf(rid) || (bl.agentNames || {})[aid] || "فريق";
      (items || []).forEach(it => {
        let state = "todo";
        if (it.status === "done") state = "done";
        else if (ev && (ev.kind === "start" || ev.kind === "progress")) state = "working";
        else if (ev && (Date.now() - Date.parse(ev.at)) / 60000 > 75) state = "stalled";
        const iss = issueByTask[it.id];
        out.push({
          id: it.id, title: it.title || it.id, agent, roleId: rid || "", state,
          at: (iss && iss.at) || (ev && ev.at) || null, link: (iss && iss.link) || "",
          why: it.why || ""
        });
      });
    });
    const rank = { working: 0, stalled: 1, todo: 2, done: 3 };
    out.sort((a, b) => (rank[a.state] - rank[b.state]) || (Date.parse(b.at || 0) - Date.parse(a.at || 0)));
    return out;
  }

  function renderTasks(main) {
    const tasks = buildTasks();
    const c = { working: 0, stalled: 0, todo: 0, done: 0 };
    tasks.forEach(t => c[t.state]++);
    const openN = tasks.length - c.done;
    let h = `<div class="freshness"><span>${arNum(tasks.length)} مهمة · ${arNum(openN)} مفتوحة · ${arNum(c.working)} عليها موظف شغال · ${arNum(c.stalled)} موظف واقف عنها · ${arNum(c.todo)} من غير حركة</span></div>`;
    const open = tasks.filter(t => t.state !== "done");
    const done = tasks.filter(t => t.state === "done");
    h += `<section class="sec"><div class="sec-head"><h2>مهام مفتوحة</h2><span class="count">${arNum(open.length)}</span></div>`;
    if (!open.length) h += `<div class="card"><p style="font-size:13px;color:var(--muted)">مفيش مهام مفتوحة دلوقتي.</p></div>`;
    open.forEach(t => { h += taskCard(t); });
    h += `</section>`;
    if (done.length) {
      const shown = APP.showAllDone ? done : done.slice(0, 10);
      h += `<section class="sec"><div class="sec-head"><h2>خلصت</h2><span class="count">${arNum(shown.length)}${APP.showAllDone ? "" : " من " + arNum(done.length)}</span></div>`;
      shown.forEach(t => { h += taskCard(t); });
      if (!APP.showAllDone && done.length > shown.length) {
        h += `<button class="btn ghost" id="show-all-done">اعرض الـ${arNum(done.length)} كلهم</button>`;
      }
      h += `</section>`;
    }
    main.innerHTML = h;
    wire(main);
  }

  /* شريط المهمة = حالة المهمة نفسها من البيانات (مفتوحة / خلصت).
     حركة الموظف بتتكتب في سطر تحتها بالعربي الصريح، عشان ميبقاش فيه لبس
     بين «المهمة واقفة» و«الموظف واقف». */
  const EMP = {
    working: { t: "الموظف شغال عليها", cls: "ok" },
    stalled: { t: "الموظف واقف عنها", cls: "wait" },
    todo:    { t: "مفيش حركة من الموظف", cls: "" }
  };
  function taskCard(t) {
    const done = t.state === "done";
    const pill = done ? `<span class="tk-state ok">خلصت</span>` : `<span class="tk-state">مفتوحة</span>`;
    const emp = done ? null : (EMP[t.state] || EMP.todo);
    return `<article class="card task-card${t.link ? " tap" : ""}" ${t.link ? `data-link="${esc(t.link)}"` : ""}>
      <div class="tk-top">${pill}<span class="tk-agent">${esc(t.agent)}</span></div>
      <div class="tk-title">${esc(arTaskTitle(t))}</div>
      <div class="tk-meta">${emp ? `<span class="tk-emp ${emp.cls}">${emp.t}</span>` : ""}${t.at ? `<span>${emp ? "· " : ""}آخر تحديث ${clock(t.at)} · ${ago(t.at)}</span>` : `<span>${emp ? "· " : ""}مفيش تحديث مسجّل</span>`}${t.link ? `<span>· افتح المخرج ↗</span>` : ""}</div>
    </article>`;
  }

  /* ---------------- التقارير ---------------- */
  function renderReports(main) {
    const st = APP.data.state || {};
    const depts = st.departments || [];
    const today = (st.deliverables || []).filter(d => dayLabel(d.at) === "النهاردة")
      .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const fixed = today.filter(d => /صلح|إصلاح|تصليح|اتصلح|fix/i.test(String(d.title || "")));
    const tasks = buildTasks().filter(t => t.state !== "done");
    const decs = openDecisions();
    const byDept = {};
    today.forEach(d => { (byDept[d.dept || "main"] = byDept[d.dept || "main"] || []).push(d); });
    const deptName = id => { const x = depts.find(z => z.id === id); return x ? x.name : (id === "main" ? "القسم الرئيسي" : id); };

    let h = `<div class="freshness"><span>النهاردة: ${arNum(today.length)} مخرج · ${arNum(fixed.length)} إصلاح · ${arNum(tasks.length)} شغلة لسه</span></div>`;
    if (!today.length) {
      h += `<div class="empty"><div class="ic">🗓️</div><p>مفيش مخرجات مسجّلة النهاردة لسه.</p></div>`;
    } else {
      Object.entries(byDept).forEach(([dept, items]) => {
        h += `<section class="sec"><div class="sec-head"><h2>${esc(deptName(dept))}</h2><span class="count">${arNum(items.length)}</span></div>`;
        items.slice().reverse().forEach(d => {
          const who = nameOf(d.by) || (d.byName && d.byName !== "غير معروف" ? d.byName : "");
          h += `<article class="out"><div class="body"><div class="t">${esc(d.title || "")}</div>
            <div class="m">${who ? `<span class="pill navy">${esc(who)}</span>` : ""}<span>${clock(d.at)}</span></div></div>
            ${d.link ? `<a class="go" href="${esc(d.link)}" target="_blank" rel="noopener" aria-label="افتح">↗</a>` : ""}</article>`;
        });
        h += `</section>`;
      });
    }
    if (fixed.length) {
      h += `<section class="sec"><div class="sec-head"><h2>اتصلح النهاردة</h2><span class="count">${arNum(fixed.length)}</span></div><div class="card">`;
      fixed.slice().reverse().slice(0, 8).forEach(d => {
        h += `<div class="dec-item"><span class="dec-num">✓</span><div><div class="dec-t">${esc(d.title || "")}</div><div class="dec-s">${clock(d.at)}</div></div></div>`;
      });
      h += `</div></section>`;
    }
    const shownTasks = tasks.slice(0, 10), shownDecs = decs.slice(0, 6);
    const restCount = (tasks.length - shownTasks.length) + (decs.length - shownDecs.length);
    const shownRows = shownTasks.length + shownDecs.length + (restCount > 0 ? 1 : 0);
    h += `<section class="sec"><div class="sec-head"><h2>لسه مفتوح</h2><span class="count">${arNum(shownRows)}</span></div><div class="card">`;
    shownTasks.forEach(t => {
      h += `<div class="dec-item"><span class="dec-num">•</span><div><div class="dec-t">${esc(arTaskTitle(t))}</div><div class="dec-s">${esc(t.agent)} · ${TASK_STATE[t.state].t}</div></div></div>`;
    });
    shownDecs.forEach(d => {
      h += `<div class="dec-item"><span class="dec-num">؟</span><div><div class="dec-t">${esc(d.title)}</div><div class="dec-s">مستني قرار</div></div></div>`;
    });
    if (restCount > 0) h += `<div class="dec-item"><span class="dec-num">+</span><div><div class="dec-t">و${arNum(restCount)} كمان في تاب المهام</div></div></div>`;
    if (!tasks.length && !decs.length) h += `<p style="font-size:13px;color:var(--muted)">مفيش حاجة مفتوحة.</p>`;
    h += `</div></section>`;
    main.innerHTML = h;
    wire(main);
  }

  /* ---------------- الصندوق (المحادثات) ---------------- */
  async function inboxLoad() {
    try {
      const r = await fetch("/api/inbox", { credentials: "same-origin", cache: "no-store" });
      INBOX.locked = r.status === 401 || r.status === 403;
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      INBOX.threads = (j.threads || []).slice().sort((a, b) => Date.parse(b.last_at || 0) - Date.parse(a.last_at || 0));
      INBOX.unread = INBOX.threads.reduce((n, t) => n + (Number(t.unread_owner) || 0), 0);
      paintInboxBadge();
      if (INBOX.openThread) renderChatBody();
      return INBOX.threads;
    } catch (e) { return INBOX.threads; }
  }
  function paintInboxBadge() {
    const b = $("#inbox-badge");
    if (b) { b.hidden = INBOX.unread <= 0; b.textContent = INBOX.unread > 9 ? "٩+" : arNum(INBOX.unread); }
    const t = $("#tab-home-badge");
    if (t) { t.hidden = INBOX.unread <= 0; t.textContent = INBOX.unread > 9 ? "٩+" : arNum(INBOX.unread); }
  }
  /* الدور → الوكيل بتاعه (من backlog.agents) */
  const agentOfRole = roleId => {
    const bl = (APP.data && APP.data.backlog) || {};
    const hit = Object.entries(bl.agents || {}).find(([, r]) => r === roleId);
    return hit ? hit[0] : "";
  };
  const agentNameOf = id => {
    const bl = (APP.data && APP.data.backlog) || {};
    const rid = (bl.agents || {})[id];
    return nameOf(rid) || (bl.agentNames || {})[id] || id;
  };

  function openInbox() {
    let h = `<div class="sh-head"><div class="av" style="background:#e6ecf5;border-color:#cfdcec;color:var(--navy)">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg></div>
      <div style="min-width:0"><h2>المحادثات</h2><p>كلّمه ورد عليه من هنا</p></div></div>
      <div id="threads-list"><p class="btn-note">بيحمّل…</p></div>`;
    openSheet(h);
    inboxLoad().then(renderThreads);
  }
  function renderThreads() {
    const box = $("#threads-list"); if (!box) return;
    if (!INBOX.threads.length) {
      box.innerHTML = INBOX.locked
        ? `<div class="empty" style="padding:26px 10px"><div class="ic">🔒</div><p>المحادثات مقفولة مؤقتًا</p><span style="font-size:11.5px">الإدارة بتظبط مفتاح الصندوق. جرّب بعد شوية.</span></div>`
        : `<div class="empty" style="padding:26px 10px"><div class="ic">💬</div><p>مفيش محادثات لسه. افتح كارت أي موظف واضغط «كلّمه».</p></div>`;
      return;
    }
    box.innerHTML = INBOX.threads.map(t => {
      const un = Number(t.unread_owner) || 0;
      return `<article class="card tap thread-row" data-thread="${esc(t.thread)}">
        <div class="th-top"><span class="th-name">${esc(agentNameOf(t.thread))}</span>${un ? `<span class="th-un">${arNum(un)}</span>` : ""}</div>
        <div class="th-last">${t.last_text ? esc(String(t.last_text).slice(0, 90)) : "مفيش رسايل لسه — ابدأ انت"}</div>
        <div class="th-meta">${t.last_at ? ago(t.last_at) + " · " : ""}${t.last_text ? (t.last_from === "employee" ? "من الموظف" : "منك") : ""}</div>
      </article>`;
    }).join("");
    box.querySelectorAll("[data-thread]").forEach(n => { n.onclick = () => openChat(n.dataset.thread); });
  }

  async function openChat(threadId) {
    INBOX.openThread = threadId;
    INBOX.lastMsgs = [];
    const nm = agentNameOf(threadId);
    openSheet(`<div class="sh-head"><div class="av" style="background:#e6ecf5;border-color:#cfdcec;color:var(--navy);font-weight:800">${initial(threadId, nm)}</div>
      <div style="min-width:0"><h2>${esc(nm)}</h2><p id="chat-state">بيحمّل…</p></div>
      <button class="icon-btn" id="chat-close" style="background:var(--bg-2);color:var(--navy);border-color:var(--line)" aria-label="إغلاق">✕</button></div>
      <div id="chat-body" class="chat-body"></div>
      <div class="chat-send"><input id="chat-input" type="text" maxlength="4000" placeholder="اكتب رسالتك…"><button id="chat-send" aria-label="إرسال">↑</button></div>`);
    const close = $("#chat-close"); if (close) close.onclick = closeSheet;
    const sendBtn = $("#chat-send"); if (sendBtn) sendBtn.onclick = () => sendChat(threadId);
    const input = $("#chat-input");
    if (input) input.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); sendChat(threadId); } };
    await loadChat(threadId, true);
    markSeen(threadId);
    if (INBOX.threadTimer) clearInterval(INBOX.threadTimer);
    INBOX.threadTimer = setInterval(() => { if (!$("#chat-body")) { clearInterval(INBOX.threadTimer); INBOX.openThread = null; return; } loadChat(threadId, false); }, 15000);
  }

  async function loadChat(threadId, first) {
    try {
      const r = await fetch(`/api/inbox?thread=${encodeURIComponent(threadId)}&limit=200`, { credentials: "same-origin", cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      INBOX.lastMsgs = j.messages || [];
      renderChatBody(first);
    } catch (e) {
      const st = $("#chat-state"); if (st) st.textContent = "مش قادر أجيب الرسايل";
    }
  }
  function renderChatBody(scroll) {
    const box = $("#chat-body"); if (!box) return;
    const msgs = INBOX.lastMsgs;
    const st = $("#chat-state");
    const mine = msgs.filter(m => m.from === "owner").length;
    if (st) st.textContent = msgs.length ? `${arNum(msgs.length)} ${msgs.length === 1 ? "رسالة" : "رسايل"}` : "";
    if (!msgs.length) {
      box.innerHTML = `<div class="chat-empty"><div class="ic">⏳</div><p>الموظف بيشتغل على طلبك</p><span>أول ما يرد، رسالته هتوصلك هنا.</span></div>`;
      return;
    }
    box.innerHTML = msgs.map(m => {
      const own = m.from === "owner";
      return `<div class="msg ${own ? "own" : "them"}"><div class="bubble">${esc(m.text || "")}</div><div class="msg-time">${clock(m.ts)}${own ? "" : " · " + esc(agentNameOf(INBOX.openThread))}</div></div>`;
    }).join("");
    if (scroll) box.scrollTop = box.scrollHeight;
    void mine;
  }

  async function sendChat(threadId) {
    const input = $("#chat-input"); if (!input) return;
    const text = String(input.value || "").trim();
    if (!text) return;
    const btn = $("#chat-send"); if (btn) btn.disabled = true;
    try {
      const r = await fetch("/api/inbox", {
        method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
        body: JSON.stringify({ thread: threadId, text: text.slice(0, 4000) })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error === "locked" ? "الجلسة انتهت — افتح التطبيق تاني" : "مقدرتش أبعت");
      input.value = "";
      await loadChat(threadId, true);
      inboxLoad();
    } catch (e) { toast(e.message || "مقدرتش أبعت"); }
    finally { if (btn) btn.disabled = false; }
  }

  async function markSeen(threadId) {
    try {
      await fetch("/api/inbox", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "seen", thread: threadId }) });
      inboxLoad();
    } catch (_) {}
  }

  function wire(root) {
    root.querySelectorAll("[data-link]").forEach(n => { n.onclick = () => window.open(n.dataset.link, "_blank", "noopener"); });
    root.querySelectorAll("[data-role]").forEach(n => { n.onclick = (e) => { e.stopPropagation(); roleSheet(n.dataset.role); }; });
    root.querySelectorAll("[data-dec]").forEach(n => { n.onclick = () => decSheet(Number(n.dataset.dec)); });
    root.querySelectorAll("[data-dept]").forEach(n => { n.onclick = () => deptSheet(n.dataset.dept); });
    root.querySelectorAll("[data-hall]").forEach(n => {
      n.onclick = (e) => {
        e.stopPropagation();
        const y = window.scrollY;
        APP.hall = n.dataset.hall;
        render();
        window.scrollTo(0, y);
      };
    });
  }

  function decSheet(i) {
    const d = openDecisions()[i]; if (!d) return;
    let h = `<div class="sh-head"><div class="av" style="background:var(--gold-soft);border-color:#efdcaa;color:#6d4f0d;font-weight:800">؟</div>
      <div style="min-width:0"><h2>قرار مستني</h2><p>من دفتر قرارات الشركة</p></div></div>
      <div class="card" style="margin-top:4px"><div style="font-size:14px;font-weight:800;line-height:1.6">${esc(d.title)}</div>
      ${d.sub ? `<div style="font-size:12.5px;color:var(--muted);margin-top:8px;line-height:1.7">${esc(d.sub)}</div>` : ""}</div>
      <div class="sh-sec">قرارك</div>
      <textarea id="dec-answer" rows="4" placeholder="اكتب قرارك هنا…" style="width:100%;border:1.5px solid var(--line);border-radius:14px;padding:12px;font:inherit;font-size:14px;background:#fff;color:var(--text);outline:none;resize:vertical"></textarea>
      <button class="btn" id="dec-send">سجّل القرار</button>
      <p class="btn-note">القرار بيتكتب في دفتر القرارات (decisions.md) والفريق بياخده من هناك.</p>`;
    openSheet(h);
    const btn = $("#dec-send"), ta = $("#dec-answer");
    if (btn) btn.onclick = async () => {
      const answer = (ta.value || "").trim();
      if (answer.length < 2) { toast("اكتب قرارك الأول"); return; }
      btn.disabled = true; btn.textContent = "بيسجّل…";
      try {
        const r = await fetch("/api/decision", {
          method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: d.title, answer })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error === "queue_unavailable" ? "الفريق مش مستلم القرارات لسه — جرّب تاني بعد شوية" : "مقدرتش أسجل القرار");
        closeSheet(); toast("اتسجل ✓ الفريق هياخده");
        setTimeout(() => loadData(true), 1200);
      } catch (e) { toast(e.message || "حصلت مشكلة"); btn.disabled = false; btn.textContent = "سجّل القرار"; }
    };
  }

  function deptSheet(id) {
    const st = APP.data.state;
    const d = (st.departments || []).find(x => x.id === id); if (!d) return;
    const members = (d.members || []).map(roleView);
    let h = `<div class="sh-head"><div class="av" style="background:#e6ecf5;border-color:#cfdcec;color:var(--navy);font-weight:800">${deptMark(d)}</div>
      <div style="min-width:0"><h2>${esc(d.name)}</h2><p>${esc(d.now || "")}</p></div></div>`;
    h += `<div class="sh-sec">الأعضاء (${arNum(members.length)})</div>`;
    members.forEach(m => {
      h += `<div class="ev" data-role="${esc(m.id)}" style="cursor:pointer"><div class="dotcol"><i style="background:${m.status === "working" ? "var(--ok)" : m.status === "waiting" ? "var(--wait)" : "var(--idle)"}"></i></div>
        <div class="body"><div class="l1"><span class="who">${esc(m.name)}</span><span class="pill ${m.status === "working" ? "ok" : m.status === "waiting" ? "wait" : ""}">${STATUS_AR[m.status] || m.status}</span></div>
        <div class="txt">${esc(m.task || m.does)}</div></div></div>`;
    });
    openSheet(h);
    document.querySelectorAll("#sheet [data-role]").forEach(n => { n.onclick = () => roleSheet(n.dataset.role); });
  }

  /* ---------- إشعارات ---------- */
  const b64ToU8 = b64 => {
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const s = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(s, c => c.charCodeAt(0));
  };
  async function ensureSW() {
    if (!("serviceWorker" in navigator)) throw new Error("المتصفح مش بيدعم الإشعارات");
    if (APP.reg) return APP.reg;
    APP.reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    return APP.reg;
  }
  function pushState() {
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const perm = supported ? Notification.permission : "unsupported";
    let sub = APP.sub;
    if (!sub) { try { sub = JSON.parse(localStorage.getItem("push_sub") || "null"); } catch (_) {} }
    return { supported, perm, sub };
  }
  async function subscribePush() {
    const reg = await ensureSW();
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (perm !== "granted") throw new Error("لازم توافق على الإشعارات من المتصفح");
    const kr = await fetch("/api/push/key", { credentials: "same-origin" });
    if (!kr.ok) throw new Error("مفتاح الإشعارات مش متاح");
    const { key } = await kr.json();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) });
    APP.sub = sub.toJSON();
    localStorage.setItem("push_sub", JSON.stringify(APP.sub));
    try {
      const sr = await fetch("/api/push/subscribe", {
        method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
        body: JSON.stringify({ subscription: APP.sub })
      });
      APP.subStorage = sr.ok ? "ok" : "off";
    } catch (_) { APP.subStorage = "off"; }
    return APP.sub;
  }
  async function sendTestPush() {
    const st = pushState();
    const sub = st.sub || await subscribePush();
    const r = await fetch("/api/push/send", {
      method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ subscription: sub, title: "سليم جروب", body: "إشعار تجريبي — لو وصلك، الإشعارات شغالة." })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ("فشل " + r.status));
    return j;
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2600);
  }

  function notifSheet() {
    const st = pushState();
    const installed = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const line = (ok, txt, note) => `<div class="status-line ${ok ? "on" : "off"}"><span class="tick">${ok ? "✓" : "!"}</span><span>${txt}${note ? ` <span style="color:var(--faint)">${note}</span>` : ""}</span></div>`;
    let h = `<div class="sh-head"><div class="av" style="background:#e6ecf5;border-color:#cfdcec"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#12213a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg></div><div><h2>الإشعارات والتثبيت</h2><p>خلي المكتب يوصلك على الموبايل</p></div></div>`;
    h += line(installed, installed ? "التطبيق متثبت على الشاشة" : "التطبيق مش متثبت لسه", installed ? "" : "ثبّته من تحت");
    h += line(st.perm === "granted", st.perm === "granted" ? "إذن الإشعارات متاح" : st.perm === "denied" ? "الإشعارات مرفوضة من إعدادات المتصفح" : "لسه مطلبتش إذن الإشعارات");
    h += line(!!st.sub, st.sub ? "مشترك في الإشعارات" : "مش مشترك لسه");
    h += `<button class="btn" id="btn-enable">${st.perm === "granted" && st.sub ? "حدّث الاشتراك" : "شغّل الإشعارات"}</button>`;
    h += `<button class="btn gold" id="btn-test" ${st.sub ? "" : "disabled"}>ابعتلي إشعار تجريبي</button>`;
    if (!installed) h += `<button class="btn ghost" id="btn-install">ثبّت التطبيق على الشاشة</button>`;
    h += `<p class="btn-note">${st.perm === "denied" ? "الإشعارات مرفوضة — افتح إعدادات الموقع في كروم واسمح بالإشعارات." : "التثبيت من كروم: ⋮ ← «إضافة إلى الشاشة الرئيسية». ولو ظهر زر التثبيت تحت، استخدمه."}</p>`;
    h += `<p class="btn-note" style="margin-top:14px">الإشعارات الحقيقية بتيجي من السيرفر. في المرحلة دي بنتأكد إن القناة شغالة على جهازك، وبعدها بنوصّل تنبيهات الشغل الفعلية (قرار جديد، وكيل واقف، مخرج جاهز).</p>`;
    openSheet(h);

    const on = async (id, fn) => { const b = $("#" + id); if (b) b.onclick = async () => { b.disabled = true; try { await fn(); } catch (e) { toast(e.message || "حصلت مشكلة"); } finally { b.disabled = false; } }; };
    on("btn-enable", async () => { await subscribePush(); toast("الإشعارات اتشغلت"); notifSheet(); });
    on("btn-test", async () => { toast("بيبعت…"); const r = await sendTestPush(); toast("اتبعت ✓"); setTimeout(() => notifSheet(), 300); });
    on("btn-install", async () => {
      if (APP.installEvt) { APP.installEvt.prompt(); const c = await APP.installEvt.userChoice; APP.installEvt = null; if (c.outcome === "accepted") toast("اتثبت"); }
      else toast("من كروم: ⋮ ← إضافة إلى الشاشة الرئيسية");
    });
  }

  /* ---------- تشغيل ---------- */
  function setTab(tab) {
    APP.tab = tab;
    document.querySelectorAll(".tab").forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("is-active", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    render();
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  function boot() {
    const q = new URLSearchParams(location.search).get("tab");
    if (q && ["home", "team", "tasks", "outputs", "reports", "meetings"].includes(q)) APP.tab = q;
    document.querySelectorAll(".tab").forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
    $("#btn-bell").onclick = notifSheet;
    const ib = $("#btn-inbox"); if (ib) ib.onclick = openInbox;
    inboxLoad();
    if (INBOX.listTimer) clearInterval(INBOX.listTimer);
    INBOX.listTimer = setInterval(() => { if (!document.hidden) inboxLoad(); }, 60000);
    $("#backdrop").onclick = closeSheet;
    $("#sheet-grip").onclick = closeSheet;
    $(".bar-brand").onclick = () => { toast("بيحدّث…"); loadData(true); };
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });

    window.addEventListener("online", () => { toast("رجع النت"); loadData(true); });
    window.addEventListener("offline", render);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - APP.lastFetch > 45000) loadData(); });
    setInterval(() => { if (!document.hidden) loadData(); }, 60000);

    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); APP.installEvt = e; });
    window.addEventListener("appinstalled", () => { APP.installEvt = null; toast("اتثبت على الشاشة ✓"); });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", ev => {
        const d = ev.data || {};
        if (d.type === "push") { window.__lastPush = d; toast((d.title || "إشعار") + " — " + (d.body || "")); }
      });
      ensureSW().then(() => { if (Notification.permission === "granted") { const s = pushState(); if (s.sub) $("#bell-dot").hidden = false; } }).catch(() => {});
    }
    loadData();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
