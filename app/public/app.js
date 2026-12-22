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
    gapwatch:   { name: "راصد النواقص",   emoji: "🔭", dept: "company-dev", does: "بيدوّر على الناقص قبل ما نحتاجه." }
  };
  const DEPT_MARK = { main: "ر", zewoo: "ز", "company-dev": "ط" };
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

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const arNum = n => Number(n || 0).toLocaleString("ar-EG");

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
    return new Intl.DateTimeFormat("ar-EG", { hour: "numeric", minute: "2-digit" }).format(new Date(t));
  }
  function dayLabel(iso) {
    const t = Date.parse(iso); if (!t) return "";
    const d = new Date(t), now = new Date();
    const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (same(d, now)) return "النهاردة";
    if (same(d, y)) return "إمبارح";
    return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long" }).format(d);
  }
  const isStale = iso => { const t = Date.parse(iso); return t ? (Date.now() - t) / 60000 > STALE_MIN : false; };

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

  /* ---------- الحالة المشتقة ---------- */
  function roleView(id) {
    const st = (APP.data && APP.data.state) || {};
    const info = ROLES[id] || { name: id, emoji: "•", dept: "main", does: "" };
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
      id, name: info.name, emoji: info.emoji, dept: info.dept, does: info.does,
      status, last, lastDel, sched: r.schedule || null, detail: (last && last.detail) || r.detail || "",
      task: last ? last.task : "", progress: last && typeof last.progress === "number" ? last.progress : null,
      eta: last && last.eta_minutes != null ? last.eta_minutes : null, at: last ? last.at : null,
      events: evs, dels
    };
  }
  function allRoles() {
    const ids = Object.keys(ROLES);
    const st = (APP.data && APP.data.state) || {};
    Object.keys(st.roles || {}).forEach(k => { if (!ids.includes(k)) ids.push(k); });
    return ids.map(roleView);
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
      ? `${working.length === 1 ? "١ شغال" : arNum(working.length) + " شغالين"} دلوقتي · ${ago(st.updated_at)}`
      : `مفيش حد شغال دلوقتي · ${ago(st.updated_at)}`;

    // بانر
    const banner = $("#banner");
    if (!navigator.onLine) { banner.hidden = false; banner.className = "banner off"; banner.innerHTML = "مفيش نت — بتشوف آخر نسخة محفوظة"; }
    else if (APP.fromCache || isStale(st.updated_at)) { banner.hidden = false; banner.className = "banner"; banner.innerHTML = `آخر تحديث ${ago(st.updated_at)} — البيانات ممكن تكون قديمة`; }
    else banner.hidden = true;

    const pending = openDecisions().length;
    if ("setAppBadge" in navigator) {
      try { pending > 0 ? navigator.setAppBadge(pending) : navigator.clearAppBadge(); } catch (_) {}
    }
    if (APP.tab === "home") renderHome(main, roles, working);
    else if (APP.tab === "team") renderTeam(main, roles);
    else if (APP.tab === "outputs") renderOutputs(main);
    else renderMeetings(main);
  }

  function faceChip(r) {
    return `<button class="face ${r.status}" data-role="${esc(r.id)}">
      <span class="av" style="${avStyle(r.id)};font-weight:800;font-size:19px">${initial(r.id, r.name)}<i class="ring"></i></span>
      <span class="nm">${esc(r.name)}</span>
    </button>`;
  }

  function renderHome(main, roles, working) {
    const st = APP.data.state;
    const decs = openDecisions();
    const depts = st.departments || [];
    const res = st.resources || [];
    const dels = (st.deliverables || []).slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 4);

    const busy = (working.length ? working : roles.filter(r => r.last).slice(0, 4));
    let h = "";

    h += `<section class="sec"><div class="strip">${roles.map(faceChip).join("")}</div></section>`;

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
          ${r.detail ? `<div class="meta">${esc(r.detail)}</div>` : ""}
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

    if (depts.length) {
      h += `<section class="sec"><div class="sec-head"><h2>الأقسام</h2></div>`;
      depts.forEach(d => {
        h += `<article class="card dept-card tap" data-dept="${esc(d.id)}"><div class="ic">${DEPT_MARK[d.id] || "•"}</div>
          <div style="min-width:0;flex:1"><div class="nm">${esc(d.name)}</div><div class="now">${esc(d.now || "")}</div></div>
          <span class="pill ${d.status === "working" ? "ok" : ""}">${d.status === "working" ? "شغال" : "هادي"}</span></article>`;
      });
      h += `</section>`;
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
  }

  function outCard(d) {
    const named = (ROLES[d.by] && ROLES[d.by].name) || (d.byName && d.byName !== "غير معروف" ? d.byName : "") || (ROLES[d.by] ? "" : "");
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
  /* رؤساء الأقسام من بيانات المكتب. القسم الرئيسي لسه من غير رئيس متحدد:
     البيانات بتحط المنسّق رئيس عليه، والمنسّق مش بيدير حد — فمكانه متساب. */
  function headIdOf(dep) {
    if (!dep || dep.id === "main") return null;
    const hid = dep.head;
    return hid && ROLES[hid] ? hid : null;
  }
  function chiefOf(roleId) {
    const st = (APP.data && APP.data.state) || {};
    const dep = (st.departments || []).find(d => d && d.id === (ROLES[roleId] || {}).dept);
    if (!dep) return COMPANY.chief + " · " + COMPANY.chiefRole;
    const headId = headIdOf(dep);
    if (!headId) return COMPANY.chief + " · " + COMPANY.chiefRole;
    if (headId === roleId) return COMPANY.chief + " · " + COMPANY.chiefRole;
    return (ROLES[headId] ? ROLES[headId].name : headId) + " · رئيس " + dep.name;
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
  function busyAr(n) { return Number(n) === 1 ? "١ شغال" : arNum(n) + " شغالين"; }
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
        <span class="org-live"><i></i>${busyAr(working)}</span></div>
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
      const meta = DEPT_META[dep.id] || DEPT_META.main;
      const list = roles.filter(r => r.dept === dep.id);
      if (!list.length) return;
      const headId = headIdOf(dep);
      const members = headId ? list.filter(r => r.id !== headId) : list;
      const headRole = headId ? list.find(r => r.id === headId) : null;
      const busy = list.filter(r => empState(r, openTaskOf(r.id)).k === "working").length;
      h += `<section class="dept" data-dept="${esc(dep.id)}" style="--dc:${meta.color};--dc-soft:${meta.soft};--dc-line:${meta.line}">
        <header class="dept-top">
          <span class="dept-mark">${DEPT_ICON[dep.id] || DEPT_ICON.main}</span>
          <div class="dept-id"><h3>${esc(dep.name)}</h3><p>${esc(meta.fn)}</p></div>
          <span class="dept-count">${arNum(list.length)} موظفين</span>
        </header>
        <div class="dept-now">${busy ? `<b>${busyAr(busy)}</b> · ` : ""}${esc(dep.now || "شغال على شغل القسم.")}</div>`;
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
      const info = ROLES[e.role] || { name: e.role, emoji: "•" };
      const k = KIND[e.kind] || { t: e.kind, cls: "" };
      h += `<div class="ev ${esc(e.kind)}"><div class="dotcol"><i></i></div><div class="body">
        <div class="l1"><span class="who" style="color:${tone(e.role)}">${esc(info.name)}</span><span class="pill ${k.cls}">${esc(k.t)}</span><span class="when">${dayLabel(e.at)} ${clock(e.at)}</span></div>
        ${e.task ? `<div class="txt">${esc(e.task)}</div>` : ""}
        ${e.detail ? `<div class="d">${esc(e.detail)}</div>` : ""}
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
    const dept = (APP.data.state.departments || []).find(d => d.id === r.dept);
    const evs = r.events.slice().reverse().slice(0, 8);
    const dels = r.dels.slice().reverse().slice(0, 5);
    let h = `<div class="sh-head"><div class="av" style="${avStyle(r.id)};font-weight:800;font-size:20px">${initial(r.id, r.name)}</div>
      <div style="min-width:0"><h2>${esc(r.name)}</h2><p>${esc(dept ? dept.name : "")} · ${esc(r.does)}</p></div></div>`;
    h += `<div class="sh-row"><span class="k">يتبع</span><span class="v">${esc(chiefOf(id))}</span></div>`;
    h += `<div class="sh-row"><span class="k">الحالة</span><span class="v"><span class="pill ${r.status === "working" ? "ok" : r.status === "waiting" ? "wait" : ""}">${STATUS_AR[r.status] || r.status}</span></span></div>`;
    if (r.task) h += `<div class="sh-row"><span class="k">الشغل الحالي</span><span class="v">${esc(r.task)}</span></div>`;
    if (r.detail) h += `<div class="sh-row"><span class="k">آخر تفصيل</span><span class="v">${esc(r.detail)}</span></div>`;
    if (r.at) h += `<div class="sh-row"><span class="k">آخر تحديث</span><span class="v">${ago(r.at)}</span></div>`;
    if (r.lastDel) h += `<div class="sh-row"><span class="k">آخر مخرج</span><span class="v">${esc(r.lastDel.title || "")} · ${ago(r.lastDel.at)}</span></div>`;
    if (r.sched) {
      h += `<div class="sh-sec">الدورات</div>`;
      if (r.sched.cadence) h += `<div class="sh-row"><span class="k">كل قد إيه</span><span class="v">${esc(r.sched.cadence)}</span></div>`;
      if (r.sched.next_wake) h += `<div class="sh-row"><span class="k">الدورة الجاية</span><span class="v">${clock(r.sched.next_wake)} · ${ago(r.sched.next_wake).replace("قبل ", "بعد ").replace("دلوقتي", "دلوقتي")}</span></div>`;
      if (r.sched.agent) h += `<div class="sh-row"><span class="k">الوكيل</span><span class="v">${esc(r.sched.agent)}</span></div>`;
    }
    if (evs.length) {
      h += `<div class="sh-sec">آخر اللي حصل</div>`;
      evs.forEach(e => {
        const k = KIND[e.kind] || { t: e.kind, cls: "" };
        h += `<div class="ev ${esc(e.kind)}"><div class="dotcol"><i></i></div><div class="body">
          <div class="l1"><span class="pill ${k.cls}">${esc(k.t)}</span><span class="when">${dayLabel(e.at)} ${clock(e.at)}</span></div>
          ${e.task ? `<div class="txt">${esc(e.task)}</div>` : ""}${e.detail ? `<div class="d">${esc(e.detail)}</div>` : ""}</div></div>`;
      });
    }
    if (dels.length) {
      h += `<div class="sh-sec">مخرجاته</div>`;
      dels.forEach(d => { h += `<div class="sh-row"><span class="k" style="max-width:64%">${esc(d.title || "")}</span><span class="v">${d.link ? `<a href="${esc(d.link)}" target="_blank" rel="noopener">افتح ↗</a>` : clock(d.at)}</span></div>`; });
    }
    openSheet(h);
  }

  function wire(root) {
    root.querySelectorAll("[data-role]").forEach(n => { n.onclick = (e) => { e.stopPropagation(); roleSheet(n.dataset.role); }; });
    root.querySelectorAll("[data-dec]").forEach(n => { n.onclick = () => decSheet(Number(n.dataset.dec)); });
    root.querySelectorAll("[data-dept]").forEach(n => { n.onclick = () => deptSheet(n.dataset.dept); });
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
    const meta = DEPT_META[d.id] || DEPT_META.main;
    const members = (d.members || []).map(roleView);
    const headId = headIdOf(d);
    const head = headId ? members.find(m => m.id === headId) : null;
    const busy = members.filter(m => m.status === "working").length;
    let h = `<div class="sh-head"><div class="dept-mark" style="--dc:${meta.color};--dc-soft:${meta.soft};--dc-line:${meta.line}">${DEPT_ICON[d.id] || DEPT_ICON.main}</div>
      <div style="min-width:0"><h2>${esc(d.name)}</h2><p>${esc(meta.fn)} · ${arNum(members.length)} موظفين${busy ? " · " + busyAr(busy) : ""}</p></div></div>`;
    if (d.now) h += `<div class="dept-now" style="margin:2px 0 0;--dc:${meta.color};--dc-soft:${meta.soft}">${esc(d.now)}</div>`;
    h += `<div class="sh-sec">رئيس القسم</div>`;
    if (head) {
      h += `<div class="sh-row"><span class="k">${esc(head.name)}</span><span class="v">${esc(head.does || "")}</span></div>`;
    } else {
      h += `<div class="sh-row"><span class="k">${esc(COMPANY.chief)}</span><span class="v">${esc(COMPANY.chiefRole)} — القسم تابع له مباشرة</span></div>`;
    }
    h += `<div class="sh-sec">الأعضاء (${arNum(members.length)})</div>`;
    members.forEach(m => {
      const task = openTaskOf(m.id);
      const stt = empState(m, task);
      h += `<div class="ev" data-role="${esc(m.id)}" style="cursor:pointer;align-items:center">
        <div class="emp-badge" style="width:34px;height:34px;border-radius:11px;--dc:${meta.color};--dc-soft:${meta.soft};--dc-line:${meta.line}"><span class="emp-ic">${roleIcon(m.id)}</span></div>
        <div class="body"><div class="l1"><span class="who">${esc(m.name)}</span><span class="chip ${stt.cls}"><i class="dot"></i>${stt.label}</span></div>
        <div class="txt">${esc(task ? task.title : (m.lastDel ? m.lastDel.title || "" : m.does || ""))}</div></div></div>`;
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
    if (q && ["home", "team", "outputs", "meetings"].includes(q)) APP.tab = q;
    document.querySelectorAll(".tab").forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
    $("#btn-bell").onclick = notifSheet;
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
