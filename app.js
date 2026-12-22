/* مكتب الشركة — isometric office driven by state.json */
(() => {
  "use strict";

  /* ---------------- roles ---------------- */
  const ROLES = [
    { id: "builder",    name: "البنّاء",   title: "بيكتب ويبني الكود",     emoji: "🛠️", desk: [1.6, 1.4], shirt: "#b23a2e", skin: "#e8b48a", live: true , dept: "zewoo" },
    { id: "content",    name: "المحتوى",   title: "فيديو وصور وكلام",      emoji: "🎬", desk: [4.9, 1.4], shirt: "#2f6f9e", skin: "#d9a074", live: true , dept: "zewoo" },
    { id: "monitor",    name: "المراقب",   title: "بيراقب الشغل والأخطاء", emoji: "👁️", desk: [8.2, 1.4], shirt: "#d9a441", skin: "#c98b5e", live: true , dept: "main" },
    { id: "researcher", name: "باحث السوق", title: "بيبحث وبيقرا ويقارن",   emoji: "🔎", desk: [1.6, 5.0], shirt: "#3f8f7a", skin: "#e8b48a", live: true , dept: "main" },
    { id: "analyst",    name: "المحلل",    title: "بيحلل الأرقام",          emoji: "📊", desk: [4.9, 5.0], shirt: "#7a6fa8", skin: "#d9a074", live: false, dept: "main" },
    { id: "teacher",    name: "المعلّم",   title: "بيحوّل الغلط لقواعد",     emoji: "🎓", desk: [8.2, 5.0], shirt: "#8f6b4a", skin: "#c98b5e", live: true, bub: [1.6, 0.6, 3.6], dept: "main" },
    { id: "coordinator",name: "المنسّق",  title: "بيضمن مفيش مشروع بيوقف", emoji: "🧭", desk: [6.9, 6.7], shirt: "#8a4f7d", skin: "#d9a074", live: true, dept: "main" },
    { id: "archivist",  name: "أمين الأرشيف", title: "بيرتّب الملفات ويفهمها", emoji: "🗂️", desk: [2.2, 6.7], shirt: "#8f7a3f", skin: "#e8b48a", live: true, dept: "main" },
    { id: "auditor",    name: "مدقّق القرارات", title: "بيراجع القرارات قبل البناء", emoji: "🔍", shirt: "#4a6b8a", skin: "#d9a074", live: true, dept: "zewoo" },
    { id: "checker",    name: "الفحص الشامل", title: "بيفحص الشغل بعد التسليم", emoji: "🧪", shirt: "#7a8a3f", skin: "#c98b5e", live: true, dept: "zewoo" },
    { id: "rival",      name: "فاحص المنافسين", title: "بيتابع المنافسين ويقارن", emoji: "🥊", shirt: "#9e5b2f", skin: "#d9a074", live: true, dept: "zewoo" },
    { id: "dev",        name: "تطوير الشركة", title: "بيطوّر الشغل والقواعد", emoji: "🧩", shirt: "#4f7a5a", skin: "#e8b48a", live: true, dept: "company-dev" },
    { id: "gapwatch",   name: "راصد النواقص", title: "بيدوّر على الناقص قبل ما نحتاجه", emoji: "🔭", shirt: "#6a5a8a", skin: "#c98b5e", live: true, dept: "company-dev" },
    { id: "review", name: "المراجع", title: "بيراجع قبل التسليم", emoji: "🧐", shirt: "#3f5f8a", skin: "#e8b48a", live: true, dept: "main" },
    { id: "ops", name: "العمليات", title: "السجل والصلاحيات", emoji: "🗃️", shirt: "#2f6f9e", skin: "#d9a074", live: true, dept: "main" },
    { id: "prospector", name: "الباحث عن العملاء", title: "بيجيب أي داتا بمصدرها", emoji: "🔖", shirt: "#9e5b2f", skin: "#e8b48a", live: true, dept: "research" },
    { id: "qualifier", name: "مؤهّل البيانات", title: "بينضّف اللستة ويتحقق منها", emoji: "🧹", shirt: "#5f7a9e", skin: "#d9a074", live: true, dept: "research" }
  ];
  /* desks come from the roster itself: add an employee and a desk appears with it */
  function layoutRoster() {
    const n = ROLES.length;
    const cols = n <= 2 ? 2 : n <= 4 ? 2 : n <= 6 ? 3 : 4;
    const rows = Math.ceil(n / cols);
    W = cols * 2.7 + 1.6;
    D = rows * 2.5 + 1.8;
    ROLES.forEach((r, i) => {
      const row = Math.floor(i / cols), col = i % cols;
      const inRow = row === rows - 1 ? n - row * cols : cols;
      const off = (cols - inRow) * 1.35;
      r.desk = [1.1 + off + col * 2.7, 1.1 + row * 2.5];
    });
  }

  const ROLE_DOES = {
    "builder": "بيكتب الكود ويصلّح الأعطال وينشر التعديلات.",
    "content": "بيكتب إعلانات المحلات والمناديب ويجهّز صورها.",
    "monitor": "بيراقب السيرفر والأخطاء وينبّه أول ما حاجة تقع.",
    "researcher": "بيدور على معلومات السوق والأسعار ويجيب مصدرها.",
    "analyst": "بيحلل أرقام الطلبات والتكاليف ويطلع منها قرار.",
    "teacher": "بيحوّل كل غلطة حصلت لقاعدة مكتوبة.",
    "coordinator": "بيوزّع الشغل بين الموظفين ويتابع أي تعارض بينهم.",
    "archivist": "بيرتّب الملفات والقرارات في مكان واحد.",
    "auditor": "بيراجع القرارات القديمة ويتأكد إنها لسه صح.",
    "checker": "بيفحص الشغل بعد كل تعديل ويبلغ بالنتيجة.",
    "rival": "بيتابع المناديب والمنافسين ويقارن أسعارهم.",
    "dev": "بيطوّر شكل المكتب وطريقة الشغل نفسها.",
    "gapwatch": "بيدوّر على الناقص قبل ما نحتاجه.",
    "review": "بيراجع مخرجات كل الأقسام بسياق نضيف قبل ما توصل لعبدالله.",
    "ops": "بيسجل كل خطوة، وبيمسك جدول صلاحيات كل موظف.",
    "prospector": "بيجيب أي داتا تتطلب منه — عملاء، مناديب، محلات، موردين، شركات — بمصدرها، من غير ما يكلّم حد.",
    "qualifier": "بيستلم أي لستة، يراجع كل سطر، ويشيل المكرر والغلط قبل ما تتسلّم."
};

  const ROLE_BY_ID = Object.fromEntries(ROLES.map(r => [r.id, r]));
  /* اسم الدور بالعربي دايمًا: من الروستر، وبعده من role_names في state.json، وممنوع نطبع id إنجليزي */
  function roleLabel(id) {
    if (!id) return "مش متحدد";
    if (ROLE_BY_ID[id]) return ROLE_BY_ID[id].name;
    const n = (currentState && currentState.role_names) ? currentState.role_names[id] : null;
    return n || "مش متحدد";
  }

  const STATUS_AR = { working: "شغال", waiting: "مستني دورته", idle: "مستني دورته", coming: "قادم", unknown: "مش معروف" };
  const STALE_MIN = 30;
  /* a status nobody refreshed for 30 minutes is not shown as if it were current */
  function isStale(o) {
    if (!o || !o.updated_at) return false;
    const t = Date.parse(o.updated_at);
    if (!t) return false;
    return (Date.now() - t) / 60000 > STALE_MIN;
  }
  const STALE_TEXT = "مفيش تحديث من أكتر من ٣٠ دقيقة";
  const KIND_AR = { start: "بدأ", progress: "شغّال", done: "خلص", blocked: "متوقف", note: "ملاحظة", idle: "فضي", meeting: "اجتماع" };

  /* ---------------- geometry ---------------- */
  const C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6);
  let W = 10, D = 9.2;
  const WALL = 3.2;
  let VB = { x: -9.5, y: -4, w: 19, h: 14 };
  const SCENE_W = 760, SCENE_H = 560, UNIT = SCENE_W / 19, VB_Y = -4;

  const pt = (x, y, z = 0) => ({ x: (x - y) * C, y: (x + y) * S - z });
  const toPx = p => ({ x: (p.x + 9.5) * UNIT, y: (p.y - VB_Y) * UNIT });
  const P = (x, y, z = 0) => { const p = pt(x, y, z); return `${p.x.toFixed(3)},${p.y.toFixed(3)}`; };

  const esc = s => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* ---------------- scene ---------------- */
  function box(x, y, w, d, h, cols) {
    const top = [P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h)].join(" ");
    const right = [P(x + w, y, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x + w, y, h)].join(" ");
    const left = [P(x, y + d, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x, y + d, h)].join(" ");
    return `<polygon points="${left}" fill="${cols.left}"/>` +
           `<polygon points="${right}" fill="${cols.right}"/>` +
           `<polygon points="${top}" fill="${cols.top}"/>`;
  }

  function desk(role, index, numeric) {
    const [x, y] = role.desk;
    let g = `<g class="desk-group">`;
    g += `<ellipse cx="${pt(x + 1.0, y + 0.55).x.toFixed(2)}" cy="${pt(x + 1.0, y + 0.55).y.toFixed(2)}" rx="0.52" ry="0.3" fill="rgba(0,0,0,.14)"/>`;
    // chair back behind the sitter
    g += box(x + 0.55, y + 0.62, 0.62, 0.16, 0.62, { top: "#3d4d66", right: "#2b3a52", left: "#22304a" });
    // desk top + legs
    g += box(x, y + 0.55, 2.0, 1.05, 0.72, { top: "#d79a68", right: "#b0713f", left: "#8d5730" });
    g += box(x + 0.05, y + 0.6, 0.12, 0.12, 0.72, { top: "#7a4b28", right: "#6a4023", left: "#5c371d" });
    g += box(x + 1.83, y + 0.6, 0.12, 0.12, 0.72, { top: "#7a4b28", right: "#6a4023", left: "#5c371d" });
    // monitor on the far side of the desk
    g += box(x + 1.42, y + 0.6, 0.5, 0.16, 0.62, { top: "#243349", right: "#182437", left: "#101a2a" });
    g += `<polygon points="${P(x + 1.44, y + 0.6, 1.28)} ${P(x + 1.92, y + 0.6, 1.28)} ${P(x + 1.92, y + 0.6, 0.78)} ${P(x + 1.44, y + 0.6, 0.78)}" fill="#0d1826" opacity=".92"/>`;
    g += `<polygon points="${P(x + 1.48, y + 0.6, 1.22)} ${P(x + 1.88, y + 0.6, 1.22)} ${P(x + 1.88, y + 0.6, 0.84)} ${P(x + 1.48, y + 0.6, 0.84)}" fill="#2f9e6b" opacity=".7"/>`;
    // papers + mug
    g += box(x + 0.22, y + 0.95, 0.3, 0.24, 0.05, { top: "#f7f1e7", right: "#ded4c3", left: "#cfc4b1" });
    g += box(x + 1.02, y + 1.02, 0.15, 0.15, 0.13, { top: "#e8e0d2", right: "#cdc2ae", left: "#bdb29e" });
    // front edge: a number in the big room (names live in the list under it), the name in a small room
    const pl = pt(x + 1.0, y + 2.25, 0.02);
    if (numeric) {
      g += `<circle cx="${pl.x.toFixed(2)}" cy="${(pl.y - 0.18).toFixed(2)}" r="0.3" fill="#f7f1e7" stroke="#b9a887" stroke-width="0.04"/>`;
      g += `<text x="${pl.x.toFixed(2)}" y="${(pl.y - 0.07).toFixed(2)}" text-anchor="middle" font-size="0.4" font-weight="800" fill="#4a3a26" font-family="Cairo,sans-serif">${index + 1}</text>`;
    } else {
      g += `<text x="${pl.x.toFixed(2)}" y="${pl.y.toFixed(2)}" text-anchor="middle" font-size="0.46" font-weight="800" fill="#4a3a26" opacity=".85" font-family="Cairo,sans-serif">${esc(role.name)}</text>`;
    }
    g += `</g>`;
    return g;
  }

  function person(role, st, away, returning) {
    const [dx, dy] = role.desk;
    const cx = dx + 0.85, cy = dy + 1.12;
    const base = pt(cx, cy, 0);
    const act = roleActivity(role.id);
    const status = !role.live ? "coming" : act.tone === "active" ? "working" : act.tone === "late" ? "waiting" : act.tone === "nosched" ? "idle" : "idle";
    const ringColor = !role.live ? "#8b94a4" : act.tone === "active" ? "#2f9e6b" : act.tone === "late" ? "#c0392b" : act.tone === "nosched" ? "#d9a441" : "#8b94a4";
    const X = base.x.toFixed(2), Y = base.y.toFixed(2);
    let extra = "";
    if (returning) {
      const dx = (DOOR.x - base.x).toFixed(1), dy = (DOOR.y - base.y).toFixed(1);
      extra = ` style="transform:translate(${dx}px,${dy}px);opacity:.15"`;
    }
    let g = `<g class="person ${status === "working" ? "is-working" : ""}${away ? " away" : ""}${returning ? " returning" : ""}" data-role="${role.id}"${extra}>`;
    g += `<ellipse class="ring" cx="${X}" cy="${Y}" rx="0.62" ry="0.3" fill="none" stroke="${ringColor}" stroke-width="0.07" opacity="${status === "working" ? ".95" : ".5"}"/>`;
    g += `<ellipse cx="${X}" cy="${Y}" rx="0.44" ry="0.2" fill="rgba(0,0,0,.2)"/>`;
    if (status === "coming") {
      g += `<ellipse cx="${X}" cy="${(base.y - 0.5).toFixed(2)}" rx="0.28" ry="0.14" fill="#7a6650" opacity=".35"/>`;
      g += `</g>`;
      return g;
    }
    const bodyY = base.y - 0.62;
    // legs / seat
    g += `<ellipse cx="${X}" cy="${(base.y - 0.16).toFixed(2)}" rx="0.34" ry="0.16" fill="#2b3a52"/>`;
    // torso
    g += `<ellipse cx="${X}" cy="${bodyY.toFixed(2)}" rx="0.34" ry="0.4" fill="${role.shirt}"/>`;
    // arms on the desk
    g += `<ellipse cx="${(base.x - 0.3).toFixed(2)}" cy="${(bodyY + 0.12).toFixed(2)}" rx="0.11" ry="0.2" fill="${role.skin}" opacity=".95"/>`;
    g += `<ellipse cx="${(base.x + 0.3).toFixed(2)}" cy="${(bodyY + 0.12).toFixed(2)}" rx="0.11" ry="0.2" fill="${role.skin}" opacity=".95"/>`;
    // neck + head
    g += `<ellipse cx="${X}" cy="${(bodyY - 0.34).toFixed(2)}" rx="0.12" ry="0.1" fill="${role.skin}"/>`;
    g += `<circle cx="${X}" cy="${(bodyY - 0.58).toFixed(2)}" r="0.26" fill="${role.skin}"/>`;
    g += `<path d="M${(base.x - 0.27).toFixed(2)},${(bodyY - 0.64).toFixed(2)} a0.27,0.27 0 0 1 0.54,0 z" fill="#2a2118" opacity=".9"/>`;
    g += `</g>`;
    return g;
  }

  function buildScene() {
    layoutRoster();
    const parts = [];
    // floor
    parts.push(`<polygon points="${P(0, 0)} ${P(W, 0)} ${P(W, D)} ${P(0, D)}" fill="#efe3d1"/>`);
    for (let i = 1; i < W; i++) parts.push(`<line x1="${pt(i, 0).x}" y1="${pt(i, 0).y}" x2="${pt(i, D).x}" y2="${pt(i, D).y}" stroke="#e3d5c0" stroke-width="0.02"/>`);
    for (let j = 1; j < D; j++) parts.push(`<line x1="${pt(0, j).x}" y1="${pt(0, j).y}" x2="${pt(W, j).x}" y2="${pt(W, j).y}" stroke="#e3d5c0" stroke-width="0.02"/>`);
    // rug
    parts.push(`<polygon points="${P(2.2, D * 0.34)} ${P(W - 2.2, D * 0.34)} ${P(W - 2.2, D * 0.66)} ${P(2.2, D * 0.66)}" fill="#e2cbb0" opacity=".55"/>`);
    // walls
    parts.push(`<polygon points="${P(0, 0, 0)} ${P(W, 0, 0)} ${P(W, 0, WALL)} ${P(0, 0, WALL)}" fill="#22364f"/>`);
    parts.push(`<polygon points="${P(0, 0, 0)} ${P(0, D, 0)} ${P(0, D, WALL)} ${P(0, 0, WALL)}" fill="#1b2c47"/>`);
    // wall trim
    parts.push(`<polyline points="${P(0, 0, WALL)} ${P(W, 0, WALL)}" fill="none" stroke="#3c5478" stroke-width="0.06"/>`);
    parts.push(`<polyline points="${P(0, 0, WALL)} ${P(0, D, WALL)}" fill="none" stroke="#31486a" stroke-width="0.06"/>`);
    // windows on right wall (y=0)
    for (const wx of (W > 10.5 ? [1.4, 4.8, 8.2] : [1.6, 5.0])) {
      parts.push(`<polygon points="${P(wx, 0, 1.5)} ${P(wx + 2.2, 0, 1.5)} ${P(wx + 2.2, 0, 2.7)} ${P(wx, 0, 2.7)}" fill="#8fc7e8" opacity=".85"/>`);
      parts.push(`<polygon points="${P(wx, 0, 1.5)} ${P(wx + 2.2, 0, 1.5)} ${P(wx + 2.2, 0, 2.7)} ${P(wx, 0, 2.7)}" fill="none" stroke="#16253c" stroke-width="0.06"/>`);
      parts.push(`<line x1="${pt(wx + 1.1, 0, 1.5).x}" y1="${pt(wx + 1.1, 0, 1.5).y}" x2="${pt(wx + 1.1, 0, 2.7).x}" y2="${pt(wx + 1.1, 0, 2.7).y}" stroke="#16253c" stroke-width="0.05"/>`);
    }
    // clock on left wall (x=0)
    const clk = pt(0, 2.6, 2.3);
    parts.push(`<circle cx="${clk.x.toFixed(2)}" cy="${clk.y.toFixed(2)}" r="0.42" fill="#f7f1e7" stroke="#16253c" stroke-width="0.05"/>`);
    parts.push(`<line x1="${clk.x.toFixed(2)}" y1="${clk.y.toFixed(2)}" x2="${(clk.x + 0.02).toFixed(2)}" y2="${(clk.y - 0.3).toFixed(2)}" stroke="#12213a" stroke-width="0.05"/>`);
    parts.push(`<line x1="${clk.x.toFixed(2)}" y1="${clk.y.toFixed(2)}" x2="${(clk.x - 0.18).toFixed(2)}" y2="${(clk.y + 0.04).toFixed(2)}" stroke="#12213a" stroke-width="0.05"/>`);
    // board on left wall
    parts.push(`<polygon points="${P(0, 4.0, 1.2)} ${P(0, 6.4, 1.2)} ${P(0, 6.4, 2.5)} ${P(0, 4.0, 2.5)}" fill="#f7f1e7" opacity=".9"/>`);
    parts.push(`<polygon points="${P(0, 4.0, 1.2)} ${P(0, 6.4, 1.2)} ${P(0, 6.4, 2.5)} ${P(0, 4.0, 2.5)}" fill="none" stroke="#16253c" stroke-width="0.05"/>`);

    // props behind desks
    // shelf on right wall
    parts.push(box(W - 1.3, 0.15, 0.9, 0.5, 1.7, { top: "#8d5730", right: "#6a4023", left: "#5c371d" }));
    parts.push(box(W - 1.25, 0.2, 0.8, 0.4, 0.12, { top: "#d79a68", right: "#b0713f", left: "#8d5730" }));

    // desks + people, sorted by depth
    const items = ROLES.filter(r => r.scene !== false).map((r, i) => ({ role: r, i, depth: r.desk[0] + r.desk[1] }));
    items.sort((a, b) => a.depth - b.depth);
    const stateMap = currentState.roles || {};
    for (const it of items) {
      const st = stateMap[it.role.id] || {};
      parts.push(desk(it.role, it.i, true));
      const inMeeting = currentState.meeting && (currentState.meeting.roles || []).includes(it.role.id);
      const comingBack = !inMeeting && returningRoles.includes(it.role.id);
      parts.push(person(it.role, it.role.live ? st : { status: "coming" }, inMeeting, comingBack));
    }

    // plants
    const plant = (px0, py0) => {
      const b = pt(px0, py0, 0);
      return `<g><ellipse cx="${b.x.toFixed(2)}" cy="${b.y.toFixed(2)}" rx="0.42" ry="0.2" fill="rgba(0,0,0,.15)"/>` +
        `<polygon points="${P(px0 - 0.28, py0 - 0.28, 0)} ${P(px0 + 0.28, py0 - 0.28, 0)} ${P(px0 + 0.28, py0 + 0.28, 0)} ${P(px0 - 0.28, py0 + 0.28, 0)}" fill="#a8552f"/>` +
        `<ellipse cx="${b.x.toFixed(2)}" cy="${(b.y - 0.45).toFixed(2)}" rx="0.4" ry="0.34" fill="#3f8f5f"/>` +
        `<ellipse cx="${(b.x - 0.22).toFixed(2)}" cy="${(b.y - 0.62).toFixed(2)}" rx="0.26" ry="0.2" fill="#4ea36e"/>` +
        `<ellipse cx="${(b.x + 0.24).toFixed(2)}" cy="${(b.y - 0.66).toFixed(2)}" rx="0.24" ry="0.18" fill="#357a52"/></g>`;
    };
    parts.push(plant(0.45, D - 0.55));
    parts.push(plant(W - 0.5, D - 0.55));
    parts.push(plant(0.6, 0.6));

    // coffee corner
    parts.push(box(W - 1.5, D - 1.4, 1.1, 0.6, 0.7, { top: "#3d4d66", right: "#2b3a52", left: "#22304a" }));
    parts.push(box(W - 1.35, D - 1.3, 0.3, 0.3, 0.2, { top: "#e8e0d2", right: "#cdc2ae", left: "#bdb29e" }));

    return parts.join("");
  }

  /* ---------------- state ---------------- */
  let currentState = { roles: {}, events: [], meeting: null, updated_at: null };
  let lastSig = "";
  let returningRoles = [];
  const DOOR = { x: (10 - 7) * Math.cos(Math.PI / 6), y: (10 + 7) * Math.sin(Math.PI / 6) };
  let lastGood = 0;
  let lastGoodAt = null;
  let NOW = Date.now();
  let DATA_FRESH = false;   // true only when the API answered just now
  let BACKLOG = { agents: {}, queues: {} };
  let backlogAt = 0;
  let ISSUE_OUTS = [];
  let issuesAt = 0;

  // GitHub's raw CDN keeps files for minutes, so read through the API (fresh,
  // 60 requests/hour per IP) and fall back to raw only when that is throttled.
  const STATE_API = "https://api.github.com/repos/abdallah5555/office/contents/state.json?ref=main";
  const STATE_RAW = "https://raw.githubusercontent.com/abdallah5555/office/main/state.json";
  const BACKLOG_RAW = "https://raw.githubusercontent.com/abdallah5555/office/main/backlog.json";
  const BACKLOG_API = "https://api.github.com/repos/abdallah5555/office/contents/backlog.json?ref=main";
  const ISSUES_API = "https://api.github.com/repos/abdallah5555/office/issues?state=all&per_page=100";
  const ISSUES_SNAP = "https://raw.githubusercontent.com/abdallah5555/office/main/issues.json";
  const DECISIONS_API = "https://api.github.com/repos/abdallah5555/office/contents/decisions.md?ref=main";
  const DECISIONS_RAW = "https://raw.githubusercontent.com/abdallah5555/office/main/decisions.md";
  const CACHE_KEY = "office.state.v1";
  const POLL_MS = 120000;

  function readCache() {
    try { const raw = localStorage.getItem(CACHE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function writeCache(s) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  async function fetchState() {
    const force = new URLSearchParams(location.search).get("force");
    if (force === "fail") throw new Error("forced failure");
    if (force !== "raw") {
      try {
        const res = await fetch(STATE_API + "&t=" + Date.now(), {
          cache: "no-store",
          headers: { Accept: "application/vnd.github.raw" }
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (!data || typeof data !== "object") throw new Error("bad state");
        return { data: data, via: "api" };
      } catch (e) { /* fall through to the cached copy */ }
    }
    const res = await fetch(STATE_RAW + "?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!data || typeof data !== "object") throw new Error("bad state");
    return { data: data, via: "raw" };
  }

  /* what the page shows: a status nobody refreshed is "between turns", never a guess */
  function displayStatus(id) {
    const rs = (currentState.roles || {})[id] || {};
    const raw = roleStatus(id);
    if (raw === "coming") return "coming";
    if (!rs.status) return "unknown";
    if (isStale(rs)) return "idle";
    return raw;
  }

  function roleStatus(id) {
    const r = ROLE_BY_ID[id];
    if (!r) return "idle";
    if (!r.live) return "coming";
    return roleActivity(id).tone;
  }

  /* ---------------- bubbles ---------------- */
  const BW = 142, BH = 74, GAP = 8;

  function anchorPx(role) {
    const [dx, dy] = role.desk;
    const p = pt(dx + 1.0, dy + 0.62, 1.95);
    return toPx(p);
  }

  function overlaps(a, b) {
    return !(a.x + a.w + GAP <= b.x || b.x + b.w + GAP <= a.x ||
             a.y + a.h + GAP <= b.y || b.y + b.h + GAP <= a.y);
  }

  function layout(items) {
    const placed = [];
    for (const it of items) {
      const a = anchorPx(it.role);
      let w = BW, h = BH;
      let x = Math.max(8, Math.min(SCENE_W - w - 8, a.x - w / 2));
      let y = a.y - h - 12;
      let tries = 0;
      let box = { x, y, w, h };
      while (placed.some(p => overlaps(box, p)) && tries < 30) {
        tries++;
        if (tries <= 8) { y -= 14; }
        else {
          y = a.y - h - 12 - Math.floor((tries - 9) / 2) * 18;
          x += (tries % 2 === 0 ? 34 : -34);
          x = Math.max(8, Math.min(SCENE_W - w - 8, x));
        }
        box = { x, y, w, h };
      }
      box.y = Math.max(6, box.y);
      placed.push(box);
      it.box = box;
    }
    return items;
  }

  const AR = n => String(n);

  function fmtLeft(seconds) {
    if (seconds == null || isNaN(seconds)) return "";
    if (seconds <= 0) return "قرب يخلص";
    if (seconds < 90) return "باقي " + AR(Math.round(seconds)) + " ث";
    const m = Math.round(seconds / 60);
    if (m < 60) return "باقي " + AR(m) + " د";
    const h = Math.floor(m / 60), r = m % 60;
    return "باقي " + AR(h) + " س" + (r ? " و" + AR(r) + " د" : "");
  }

  function leftSeconds(st) {
    if (st.eta_minutes == null) return null;
    const since = st.updated_at ? new Date(st.updated_at).getTime() : 0;
    const elapsed = since ? (Date.now() - since) / 1000 : 0;
    return st.eta_minutes * 60 - elapsed;
  }

  function relAr(iso) {
    if (!iso) return "—";
    const t = new Date(iso).getTime();
    if (!t) return "—";
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 60) return "من " + AR(s) + " ث";
    const m = Math.round(s / 60);
    if (m < 60) return "من " + AR(m) + " د";
    const h = Math.round(m / 60);
    if (h < 24) return "من " + AR(h) + " س";
    return "من " + AR(Math.round(h / 24)) + " ي";
  }

  let focusId = null;

  function pct(p) {
    return { x: ((p.x - VB.x) / VB.w) * 100, y: ((p.y - VB.y) / VB.h) * 100 };
  }

  /* the drawing is fit to whatever room size the roster needs */
  function applyViewBox(el) {
    const pad = 0.7;
    const a = pt(0, 0, WALL), b = pt(W, 0, WALL), c = pt(W, D), d = pt(0, D);
    const xs = [a.x, b.x, c.x, d.x], ys = [a.y, b.y, c.y, d.y];
    const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad;
    const minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
    VB = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    el.setAttribute("viewBox", `${minX.toFixed(2)} ${minY.toFixed(2)} ${VB.w.toFixed(2)} ${VB.h.toFixed(2)}`);
    el.style.aspectRatio = `${VB.w.toFixed(2)} / ${VB.h.toFixed(2)}`;
  }

  /* keeps every name tag readable: nudges a tag up or sideways until it stops touching another one */
  function layoutPills(host) {
    const pills = [...host.querySelectorAll(".pill")];
    if (!pills.length) return;
    const W = host.clientWidth, H = host.clientHeight;
    const GAP = 4;
    const placed = [];
    const hits = (b) => placed.some(p =>
      b.x < p.x + p.w + GAP && b.x + b.w + GAP > p.x &&
      b.y < p.y + p.h + GAP && b.y + b.h + GAP > p.y);
    for (const el of pills) {
      const w = el.offsetWidth, h = el.offsetHeight;
      const ax = el.offsetLeft, ay = el.offsetTop;
      const cands = [];
      for (let row = 0; row < 5; row++) {
        for (const sx of [0, -0.62, 0.62, -1.15, 1.15]) {
          const dy = -row * (h + GAP);
          cands.push([sx * w, dy, Math.abs(dy) * 1.4 + Math.abs(sx * w)]);
        }
      }
      cands.sort((p, q) => p[2] - q[2]);
      let box = null;
      for (const [dx, dy] of cands) {
        const x = Math.max(2, Math.min(ax + dx - w / 2, W - w - 2));
        const y = Math.max(2, Math.min(ay + dy - h, H - h - 2));
        const b = { x, y, w, h };
        if (!hits(b)) { box = b; break; }
      }
      if (!box) {
        const x = Math.max(2, Math.min(ax - w / 2, W - w - 2));
        const y = Math.max(2, Math.min(ay - h, H - h - 2));
        box = { x, y, w, h };
      }
      placed.push(box);
      el.style.left = (box.x + w / 2) + "px";
      el.style.top = (box.y + h) + "px";
    }
  }


  /* one room scene for a department: desks and people, drawn the same way as the office */
  function miniRoom(roles) {
    const list = roles.slice(0);
    const n = Math.max(list.length, 1);
    const cols = n <= 2 ? 2 : n <= 4 ? 2 : n <= 6 ? 3 : 4;
    const rows = Math.ceil(n / cols);
    const oldW = W, oldD = D;
    W = cols * 2.7 + 1.6;
    D = rows * 2.5 + 1.8;
    const WALLM = 2.1;
    const parts = [];
    parts.push(`<polygon points="${P(0, 0)} ${P(W, 0)} ${P(W, D)} ${P(0, D)}" fill="#efe3d1"/>`);
    for (let i = 1; i < W; i++) parts.push(`<line x1="${pt(i, 0).x}" y1="${pt(i, 0).y}" x2="${pt(i, D).x}" y2="${pt(i, D).y}" stroke="#e3d5c0" stroke-width="0.02"/>`);
    for (let j = 1; j < D; j++) parts.push(`<line x1="${pt(0, j).x}" y1="${pt(0, j).y}" x2="${pt(W, j).x}" y2="${pt(W, j).y}" stroke="#e3d5c0" stroke-width="0.02"/>`);
    parts.push(`<polygon points="${P(0, 0, 0)} ${P(W, 0, 0)} ${P(W, 0, WALLM)} ${P(0, 0, WALLM)}" fill="#22364f"/>`);
    parts.push(`<polygon points="${P(0, 0, 0)} ${P(0, D, 0)} ${P(0, D, WALLM)} ${P(0, 0, WALLM)}" fill="#1b2c47"/>`);
    parts.push(`<polyline points="${P(0, 0, WALLM)} ${P(W, 0, WALLM)}" fill="none" stroke="#3c5478" stroke-width="0.06"/>`);
    parts.push(`<polyline points="${P(0, 0, WALLM)} ${P(0, D, WALLM)}" fill="none" stroke="#31486a" stroke-width="0.06"/>`);
    const wx0 = 1.2;
    parts.push(`<polygon points="${P(wx0, 0, 1.5)} ${P(wx0 + 2.0, 0, 1.5)} ${P(wx0 + 2.0, 0, 2.6)} ${P(wx0, 0, 2.6)}" fill="#8fc7e8" opacity=".85"/>`);
    parts.push(`<polygon points="${P(wx0, 0, 1.5)} ${P(wx0 + 2.0, 0, 1.5)} ${P(wx0 + 2.0, 0, 2.6)} ${P(wx0, 0, 2.6)}" fill="none" stroke="#16253c" stroke-width="0.06"/>`);
    const seated = list.map((r, i) => {
      const row = Math.floor(i / cols), col = i % cols;
      const inRow = row === rows - 1 ? n - row * cols : cols;
      const off = (cols - inRow) * 1.35;
      return Object.assign({}, r, { desk: [1.1 + off + col * 2.7, 1.1 + row * 2.5] });
    });
    const rugX0 = Math.max(0.8, W * 0.22), rugX1 = Math.min(W - 0.8, W * 0.78);
    parts.push(`<polygon points="${P(rugX0, D * 0.3)} ${P(rugX1, D * 0.3)} ${P(rugX1, D * 0.72)} ${P(rugX0, D * 0.72)}" fill="#e2cbb0" opacity=".5"/>`);
    const pl = pt(0.55, D - 0.5, 0);
    parts.push(`<g><ellipse cx="${pl.x.toFixed(2)}" cy="${pl.y.toFixed(2)}" rx="0.4" ry="0.18" fill="rgba(0,0,0,.15)"/>` +
      `<polygon points="${P(0.3, D - 0.78, 0)} ${P(0.8, D - 0.78, 0)} ${P(0.8, D - 0.22, 0)} ${P(0.3, D - 0.22, 0)}" fill="#a8552f"/>` +
      `<ellipse cx="${pl.x.toFixed(2)}" cy="${(pl.y - 0.5).toFixed(2)}" rx="0.38" ry="0.32" fill="#3f8f5f"/>` +
      `<ellipse cx="${(pl.x - 0.2).toFixed(2)}" cy="${(pl.y - 0.68).toFixed(2)}" rx="0.24" ry="0.18" fill="#4ea36e"/></g>`);
    const stateMap = currentState.roles || {};
    const meeting = (currentState.meeting && currentState.meeting.roles) || [];
    const items = seated.map((r, i) => ({ role: r, i, depth: r.desk[0] + r.desk[1] }));
    items.sort((x, y) => x.depth - y.depth);
    for (const it of items) {
      parts.push(desk(it.role, it.i));
      const st = it.role.live ? (stateMap[it.role.id] || {}) : { status: "coming" };
      parts.push(person(it.role, st, meeting.includes(it.role.id), false));
    }
    const pad = 0.4;
    const a = pt(0, 0, WALLM), b = pt(W, 0, WALLM), c = pt(W, D), d = pt(0, D);
    const xs = [a.x, b.x, c.x, d.x], ys = [a.y, b.y, c.y, d.y];
    const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad;
    const minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
    const vb = `${minX.toFixed(2)} ${minY.toFixed(2)} ${(maxX - minX).toFixed(2)} ${(maxY - minY).toFixed(2)}`;
    W = oldW; D = oldD;
    return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${parts.join("")}</svg>`;
  }

  function renderBubbles() {
    /* names live on the desks themselves; a tag per person turned the room into a pile of labels */
    const host = document.getElementById("bubbles");
    if (host) host.innerHTML = "";
  }


  function renderFocusCard() {
    const card = document.getElementById("focus-card");
    if (!focusId) { card.hidden = true; return; }
    const r = ROLE_BY_ID[focusId];
    const act = roleActivity(focusId);
    const sch = schedLine(focusId);
    card.innerHTML = `<div class="fc-top">
        <span class="fc-dot ${act.tone}"></span>
        <span class="fc-name">${esc(r.name)}</span>
        <span class="fc-state">${esc(act.label)}</span>
      </div>
      <div class="fc-task">${esc(outLine(focusId))}</div>
      <div class="fc-meta"><span class="${sch.warn ? "is-warn" : ""}">${esc(sch.text)}</span></div>`;
    card.hidden = false;
  }

  function setFocus(id) {
    focusId = id;
    const inner = document.getElementById("room-inner");
    const card = document.getElementById("focus-card");
    const reset = document.getElementById("reset-view");
    if (!id) {
      inner.style.transform = "";
      card.hidden = true;
      reset.hidden = true;
      renderBubbles();
      return;
    }
    const r = ROLE_BY_ID[id];
    const [dx, dy] = r.desk;
    const a = pct(pt(dx + 1.0, dy + 1.0, 0.9));
    inner.style.transformOrigin = `${a.x.toFixed(2)}% ${a.y.toFixed(2)}%`;
    inner.style.transform = "scale(2.05)";
    reset.hidden = false;
    renderBubbles();
    renderFocusCard();
  }

  /* ---------------- header + team ---------------- */
  function timeAr(d) {
    const h = d.getHours(), m = d.getMinutes();
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return (h < 12 ? "ص" : "م") === "ص" ? `${h12}:${String(m).padStart(2, "0")} ص` : `${h12}:${String(m).padStart(2, "0")} م`;
  }

  function relAr(iso) {
    if (!iso) return "";
    const t = new Date(iso).getTime();
    if (!t) return "";
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 60) return "الآن";
    const m = Math.round(s / 60);
    if (m < 60) return "من " + m + "د";
    const h = Math.round(m / 60);
    if (h < 24) return "من " + h + "س";
    return "من " + Math.round(h / 24) + "ي";
  }

  function renderHeader() {
    if (dataUnknown()) {
      document.getElementById("summary").textContent = currentState.updated_at
        ? "البيانات مش محدّثة — آخر تحديث " + whenAr(currentState.updated_at)
        : "البيانات مش محدّثة";
      document.title = "مكتب الشركة";
      return;
    }
    const deps = (currentState.departments || []).filter(d => d && d.name);
    const groups = new Map();
    for (const d of deps) {
      const s = deptState(d);
      const g = groups.get(s.tone) || { tone: s.tone, n: 0, min: null, max: null };
      g.n += 1;
      if (s.tone === "recent" || s.tone === "stale") {
        g.min = g.min === null ? s.hours : Math.min(g.min, s.hours);
        g.max = g.max === null ? s.hours : Math.max(g.max, s.hours);
      }
      groups.set(s.tone, g);
    }
    const span = (g) => g.min === g.max ? deptPhrase(g.min) : `${deptPhrase(g.min)} لـ ${deptPhrase(g.max).replace("من ", "")}`;
    const order = { working: 0, recent: 1, stale: 2, none: 3 };
    const parts = [...groups.values()].sort((x, y) => order[x.tone] - order[y.tone]).map(g => {
      const word = g.n === 1 ? "قسم" : "أقسام";
      const own = g.n === 1 ? "إنتاجه" : "إنتاجها";
      if (g.tone === "working") return `${AR(g.n)} ${word} شغال`;
      if (g.tone === "recent") return `${AR(g.n)} ${word} آخر ${own} ${span(g)}`;
      if (g.tone === "stale") return `${AR(g.n)} ${word} مفيش ${own} ${span(g)}`;
      return `${AR(g.n)} ${word} مفيش ${own} متسجل`;
    });
    let produced = 0, silent = 0, nosched = 0, late = 0, waiting = 0, none = 0, lastOut = 0;
    for (const r of ROLES) {
      if (!r.live) continue;
      const act = roleActivity(r.id);
      if (act.tone === "active") produced++;
      else if (act.tone === "waiting") waiting++;
      else if (act.tone === "silent") silent++;
      else if (act.tone === "nosched") nosched++;
      else if (act.tone === "late") late++;
      else if (act.tone === "none") none++;
      if (act.at && act.at > lastOut) lastOut = act.at;
    }
    const delivAll = allOutputs().filter(x => x && x.at && Date.parse(x.at));
    const day0 = new Date(NOW); day0.setHours(0, 0, 0, 0);
    const todayN = delivAll.filter(x => Date.parse(x.at) >= day0.getTime()).length;
    const prodBit = produced === 0 ? "مفيش دور بيشتغل"
      : produced === 1 ? "دور واحد بيشتغل"
      : produced === 2 ? "دورين بيشتغلوا"
      : `${AR(produced)} أدوار بتشتغل`;
    const bits = [prodBit];
    if (waiting) bits.push(`${AR(waiting)} مستني معاده`);
    if (late) bits.push(`${AR(late)} متأخر`);
    if (silent) bits.push(`${AR(silent)} ساكت`);
    if (nosched) bits.push(`${AR(nosched)} من غير جدولة`);
    if (none) bits.push(`${AR(none)} مفيش مخرج`);
    if (todayN) bits.push(`${AR(todayN)} مخرج النهاردة`);
    if (lastOut) bits.push(`آخر مخرج ${stampShort(lastOut)}`);
    document.getElementById("summary").textContent = bits.join(" · ");
    document.title = produced ? `(${AR(produced)}) مكتب الشركة` : "مكتب الشركة";
  }


  /* a department's state is computed from its last recorded production, never typed */
  function deptLastAt(dep) {
    const deliv = allOutputs();
    let best = 0;
    for (const x of deliv) {
      if (!x || x.dept !== dep.id || !x.at) continue;
      const t = Date.parse(x.at);
      if (t && t > best) best = t;
    }
    return best || null;
  }

  function deptPhrase(hours) {
    if (hours === 1) return "من ساعة";
    if (hours === 2) return "من ساعتين";
    return `من ${AR(hours)} ساعات`;
  }

  function dataUnknown() { return !DATA_FRESH; }

  function stateFromTime(t) {
    const mins = Math.max(0, Math.round((NOW - t) / 60000));
    if (mins < 60) return { tone: "working", label: "شغال", phrase: mins < 2 ? "دلوقتي" : `من ${AR(mins)} دقيقة`, hours: 0, lastAt: t };
    const hours = Math.max(1, Math.round(mins / 60));
    if (hours < 6) return { tone: "recent", label: `آخر إنتاج ${deptPhrase(hours)}`, phrase: deptPhrase(hours), hours, lastAt: t };
    return { tone: "stale", label: `مفيش إنتاج ${deptPhrase(hours)}`, phrase: deptPhrase(hours), hours, lastAt: t };
  }

  function deptState(dep) {
    const t = deptLastAt(dep);
    if (!t) return { tone: "none", label: "مفيش إنتاج متسجل لسه", phrase: "", lastAt: null };
    return stateFromTime(t);
  }

  function roleLastEvent(id) {
    const evs = (currentState.events || []).filter(e => e && e.role === id && e.at);
    if (!evs.length) return null;
    return evs.reduce((best, e) => (Date.parse(e.at) > Date.parse(best.at) ? e : best), evs[0]);
  }

  const EVENT_AR = { start: "بدأ", progress: "شغال على", done: "خلّص", wait: "مستني", note: "ملاحظة", idle: "وقف", deliverable: "سلّم" };

  /* a role's state comes from its recorded outputs and its recorded schedule, never from a typed word */
  function roleSched(id) {
    const st = (currentState.roles || {})[id] || {};
    const sc = st.schedule;
    if (!sc) return null;
    const next = sc.next_wake ? Date.parse(sc.next_wake) : null;
    const rec = sc.recorded_at ? Date.parse(sc.recorded_at) : null;
    return { next: next, cadence: sc.cadence || null, linked: sc.linked !== false, rec: rec, grace: Number(sc.grace_min) || 20 };
  }

  function silentSpan(ms) {
    const mins = Math.max(0, Math.round(ms / 60000));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${AR(m)}د`;
    return `${AR(h)}س ${AR(m)}د`;
  }

  function schedLine(id) {
    const sch = roleSched(id);
    if (!sch) return { text: "الجدولة الجاية: مفيش جدولة مسجلة", warn: true };
    const tail = sch.linked ? "" : " · مش مربوطة بتودو";
    const stale = sch.rec && (NOW - sch.rec) > 45 * 60000;
    const staleTxt = stale ? " · الجدولة مسجلة " + agoAr(sch.rec) : "";
    if (!sch.next) return { text: "الجدولة الجاية: " + (sch.cadence || "مفيش وقت مسجل") + tail, warn: !sch.linked };
    return { text: "الجدولة الجاية: " + stampShort(sch.next) + (sch.cadence ? " · " + sch.cadence : "") + tail + staleTxt, warn: !sch.linked || stale };
  }

  function outLine(id) {
    const out = roleOuts(id);
    if (!out.length) return "آخر مخرج: مفيش";
    const n = out.length === 1 ? "مخرج واحد" : `${AR(out.length)} مخرج`;
    return `آخر مخرج: ${whenAr(out[0].at)} · ${n} باسمه`;
  }

  function roleActivity(id) {
    const out = roleOuts(id);
    const ev = roleLastEvent(id);
    const sch = roleSched(id);
    const lastAt = out.length ? Date.parse(out[0].at) : null;
    const info = { at: lastAt, mins: lastAt ? Math.max(0, Math.round((NOW - lastAt) / 60000)) : null, ev: ev, out: out[0] || null, sched: sch };
    if (!ROLE_BY_ID[id] || !ROLE_BY_ID[id].live) return Object.assign(info, { tone: "coming", label: "قادم" });
    if (!sch) return Object.assign(info, { tone: "nosched", label: "من غير جدولة" });
    if (lastAt && NOW - lastAt <= 2 * 3600 * 1000) return Object.assign(info, { tone: "active", label: "بيشتغل" });
    const freshRec = sch.rec && (NOW - sch.rec) <= 45 * 60000;
    if (sch.next && freshRec && NOW - sch.next > sch.grace * 60000) return Object.assign(info, { tone: "late", label: "متأخر" });
    if (sch.next) return Object.assign(info, { tone: "waiting", label: "مستني معاده " + stampShort(sch.next) });
    if (lastAt) return Object.assign(info, { tone: "silent", label: "ساكت من " + silentSpan(NOW - lastAt) });
    return Object.assign(info, { tone: "none", label: "مفيش مخرج" });
  }

  /* the line under a name: the recorded output that decides the state, or the last event as extra info */
  function eventLine(act) {
    if (act && act.out) {
      const at = Date.parse(act.out.at);
      return `آخر مخرج · ${whenAr(act.out.at)} · ${agoAr(at)}`;
    }
    if (act && act.ev) {
      const at = Date.parse(act.ev.at);
      return `آخر حدث مسجل · ${whenAr(act.ev.at)} · ${agoAr(at)} — من غير مخرج`;
    }
    return "مفيش مخرج مسجل باسمه";
  }

  /* short stamp: time only when it is today */
  function stampShort(t) {
    if (!t) return "";
    const d = new Date(t);
    const n = new Date(NOW);
    if (d.toDateString() === n.toDateString()) {
      const h = d.getHours();
      const ampm = h < 12 ? "ص" : "م";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${AR(h12)}:${AR(String(d.getMinutes()).padStart(2, "0"))} ${ampm}`;
    }
    return whenAr(new Date(t).toISOString());
  }

  /* every recorded output: the repo issues first, then state.json, deduped by link */
  function allOutputs() {
    const base = Array.isArray(currentState.deliverables) ? currentState.deliverables : [];
    const seen = new Set();
    const out = [];
    for (const x of ISSUE_OUTS.concat(base)) {
      if (!x || !x.at) continue;
      const k = (x.link || "") + "|" + (x.title || "");
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(x);
    }
    return out;
  }

  async function loadIssues() {
    if (issuesAt && Date.now() - issuesAt < 5 * 60000) return;
    try {
      let list = null;
      try {
        const res = await fetch(ISSUES_API + "&t=" + Date.now(), { cache: "no-store" });
        if (res.ok) list = await res.json();
      } catch (e) { /* the API allows 60 calls an hour per IP; fall back to the snapshot */ }
      if (!Array.isArray(list)) {
        const snap = await fetch(ISSUES_SNAP + "?t=" + Date.now(), { cache: "no-store" });
        if (!snap.ok) throw new Error("bad");
        list = await snap.json();
      }
      const taskRole = {};
      const taskById = {};
      const taskAgent = {};
      for (const agent of Object.keys(BACKLOG.queues || {})) {
        for (const t of BACKLOG.queues[agent] || []) {
          taskRole[t.id] = BACKLOG.agents[agent];
          taskAgent[t.id] = agent;
          taskById[t.id] = t;
        }
      }
      const outs = [];
      for (const it of list) {
        if (!it || it.pull_request) continue;
        const m = /^\s*done\s*\|\s*([^|]+?)\s*\|\s*(\S+)\s*\|\s*(.+?)\s*$/i.exec(it.title || "");
        if (!m) continue;
        const tid = m[1].trim(), link = m[2].trim(), when = m[3].trim();
        let t = Date.parse(when.replace(" ", "T"));
        if (!t) continue;
        if (t > Date.now()) t = Date.now();   /* a future stamp is a typo, usually local time marked Z */
        const role = taskRole[tid] || null;
        /* an output nobody owns is not shown: the page would print «منتج مش مسجل» for it */
        if (!role) continue;
        const r = ROLE_BY_ID[role] || null;
        outs.push({
          by: role,
          title: taskById[tid] ? taskById[tid].title : tid,
          at: new Date(t).toISOString(),
          link: link,
          dept: r ? r.dept : "main",
          byName: (BACKLOG.agentNames || {})[taskAgent[tid]] || null,
          access: /files\.instinct\.com/.test(link) ? "login" : "open",
          issue: it.number
        });
      }
      ISSUE_OUTS = outs;
      issuesAt = Date.now();
    } catch (e) { /* keep what we have */ }
  }

  function roleOuts(id) {
    const deliv = allOutputs();
    return deliv.filter(x => x && x.by === id && x.at)
      .sort((x, y) => (Date.parse(y.at) || 0) - (Date.parse(x.at) || 0));
  }

  /* a person's record: only what is produced under that person's name */
  function roleOwn(id) {
    const deliv = allOutputs();
    let best = null;
    for (const x of deliv) {
      if (!x || x.by !== id || !x.at) continue;
      const t = Date.parse(x.at);
      if (t && (!best || t > best.t)) best = { t: t, title: x.title, at: x.at };
    }
    return best;
  }

  function waitHead(n) {
    if (n === 1) return "مستني قرار عبدالله في حاجة واحدة:";
    if (n === 2) return "مستني قرار عبدالله في حاجتين:";
    if (n <= 10) return `مستني قرار عبدالله في ${AR(n)} حاجات:`;
    return `مستني قرار عبدالله في ${AR(n)} حاجة:`;
  }

  function needsProof(o) {
    const st = o.status || "idle";
    if (st !== "working" && st !== "waiting") return false;
    const hasNum = (o.progress !== null && o.progress !== undefined) || (o.eta_minutes !== null && o.eta_minutes !== undefined);
    return hasNum && !o.evidence;
  }

  async function renderDecisions() {
    const hosts = [...document.querySelectorAll("#decisions, #building-decisions")];
    if (!hosts.length) return;
    let txt = "";
    try {
      const res = await fetch(DECISIONS_API + "&t=" + Date.now(), {
        cache: "no-store",
        headers: { Accept: "application/vnd.github.raw" }
      });
      if (!res.ok) throw new Error("bad");
      txt = await res.text();
    } catch (e) {
      try {
        const res2 = await fetch(DECISIONS_RAW + "?t=" + Date.now(), { cache: "no-store" });
        if (!res2.ok) throw new Error("bad");
        txt = await res2.text();
      } catch (e2) {
        hosts.forEach(h => { h.innerHTML = `<div class="p-empty">مش قادر أقرا قرارات.md دلوقتي</div>`; });
        return;
      }
    }
    const sections = [];
    let cur = null;
    for (const line of txt.split(/\r?\n/)) {
      if (/^##\s+/.test(line)) { cur = { title: line.replace(/^##\s+/, "").trim(), items: [] }; sections.push(cur); continue; }
      if (!cur) continue;
      const m = line.match(/^\s*-\s*(\[ \])?\s*(.+?)\s*$/);
      if (m) cur.items.push(m[2]);
    }
    /* the book now has numbered sections; show every section that still has open items */
    const live = sections.filter(s => !/اتقفلت|قاعدة الأرقام|قواعد الشركة|الأرقام اللي بتتكرر/.test(s.title) && s.items.length);
    const count = live.reduce((n, s) => n + s.items.length, 0);
    const html = `
      <div class="card dec-card">
        <div class="p-top">
          <span class="p-name">قرارات مفتوحة</span>
          <span class="dec-count">${AR(count)} ${count === 1 ? "بند" : "بنود"}</span>
        </div>
        ${live.length ? live.map((s, idx) => `<div class="dec-sub">
            <b>${esc(s.title)}</b>
            <ul class="dec-list${idx ? " wait" : ""}">${s.items.map(i => `<li>${esc(i.replace(/\*\*/g, "").replace(/`/g, ""))}</li>`).join("")}</ul>
          </div>`).join("")
        : `<div class="dec-none">مفيش قرارات مفتوحة دلوقتي</div>`}
      </div>`;
    hosts.forEach(h => { h.innerHTML = html; });
  }

  function renderDepartments() {
    const host = document.getElementById("departments");
    if (!host) return;
    const list = (currentState.departments || []).filter(d => d && d.name);
    if (!list.length) {
      host.innerHTML = `<div class="p-empty">مفيش أقسام متسجلة لسه</div>`;
      return;
    }
    host.innerHTML = list.map(d => {
      const ds = dataUnknown() ? { tone: "none", label: "مش معروف", phrase: "" } : deptState(d);
      const st = ds.tone === "working" ? "working" : ds.tone === "recent" ? "waiting" : ds.tone === "stale" ? "unknown" : "idle";
      const fresh = ds.tone === "working";
      const head = d.head ? roleLabel(d.head) : "مش متحدد";
      const members = (d.members || []).map(id => {
        const r = ROLE_BY_ID[id];
        if (!r) return "";
        const ms = dataUnknown() ? "idle" : (roleActivity(id).tone === "working" ? "working" : "idle");
        return `<span class="m-chip"><i class="${ms}"></i>${esc(r.name)}</span>`;
      }).join("");
      return `<div class="card p-card dept-card">
        <div class="p-top">
          <span class="p-name">${esc(d.name)}</span>
          <span class="c-state ${ds.tone}">${esc(ds.label)}</span>
        </div>
        <div class="p-head"><b>الرئيس:</b> ${esc(head)}</div>
        ${fresh && d.now ? `<div class="p-line">${esc(d.now)}</div>` : ""}
        ${(fresh && d.waiting && d.waiting.length) ? `<div class="p-wait"><b>${waitHead(d.waiting.length)}</b><ul class="p-wait-list">${d.waiting.map(w => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}
        ${members ? `<div class="p-members">${members}</div>` : ""}
      </div>`;
    }).join("");
  }

  function renderRoster() {
    const host = document.getElementById("roster");
    if (!host) return;
    host.innerHTML = ROLES.map((r, i) => {
      const own = roleOwn(r.id);
      return `<span class="r-chip${own ? " has-out" : ""}"><b>${i + 1}</b>${esc(r.name)}</span>`;
    }).join("");
  }

  function backlogQueue(roleId) {
    const agent = Object.keys(BACKLOG.agents || {}).find(a => BACKLOG.agents[a] === roleId);
    if (!agent) return [];
    return (BACKLOG.queues && BACKLOG.queues[agent]) || [];
  }

  /* حالات الشغل: مفتوحة → شغال → مراجعة → خلصت (المراجع بس بيقفل) */
  const TASK_STATUS_AR = { open: "مفتوحة", working: "شغال", review: "في المراجعة", done: "خلصت" };
  function taskStatusAr(t) { return TASK_STATUS_AR[(t && t.status) || "open"] || "مفتوحة"; }
  function inReview(t) { return !!t && t.status === "review"; }
  /* المرجوع من المراجعة بييجي أول الطابور */
  function queueFirst(agentId) {
    return backlogQueue(agentId)
      .filter(t => t && t.status !== "done" && t.status !== "review")
      .sort((a, b) => (a.bounced_by === "review" ? 0 : 1) - (b.bounced_by === "review" ? 0 : 1));
  }

  function roleTask(roleId) {
    const q = queueFirst(roleId);
    if (!q.length) return { now: null, next: null };
    return { now: q[0], next: q[1] || null };
  }

  async function loadBacklog() {
    if (backlogAt && Date.now() - backlogAt < 10 * 60000) return;
    try {
      let d = null;
      try {
        const res = await fetch(BACKLOG_API + "&t=" + Date.now(), {
          cache: "no-store",
          headers: { Accept: "application/vnd.github.raw" }
        });
        if (res.ok) d = await res.json();
      } catch (e) { /* fall through to raw */ }
      if (!d || typeof d !== "object") {
        const raw = await fetch(BACKLOG_RAW + "?t=" + Date.now(), { cache: "no-store" });
        if (!raw.ok) throw new Error("bad");
        d = await raw.json();
      }
      BACKLOG = { agents: d.agents || {}, queues: d.queues || {} };
      backlogAt = Date.now();
    } catch (e) { /* keep what we have */ }
  }

  function renderTeam() {
    const host = document.getElementById("team");
    host.innerHTML = ROLES.map(r => {
      const st = (currentState.roles || {})[r.id] || {};
      const outs = roleOuts(r.id);
      const act = dataUnknown() ? { tone: "none", label: "مش معروف", at: null, kind: null } : roleActivity(r.id);
      const count = dataUnknown() ? "آخر مخرج: مش معروف" : outLine(r.id);
      const task = roleTask(r.id);
      return `<div class="card" data-role="${r.id}">
        <div class="avatar">${r.emoji}</div>
        <div class="c-main">
          <div class="c-name">${esc(r.name)}</div>
          <div class="c-role">${esc(ROLE_DOES[r.id] || r.title)}</div>
          <div class="c-count ${dataUnknown() ? "unknown" : outs.length ? "has" : "zero"}">${esc(count)}</div>
          <div class="c-next${(!dataUnknown() && schedLine(r.id).warn) ? " is-warn" : ""}">${esc(dataUnknown() ? "الجدولة الجاية: مش معروف" : schedLine(r.id).text)}</div>
          <div class="c-task${task.now ? "" : " is-empty"}">${esc(task.now ? "شغال على: " + task.now.title : "مفيش مهمة في الطابور")}</div>
        ${task.now && task.now.bounced_by === "review" ? `<div class="c-task" style="color:#b23a2e;font-weight:700">مرجوع من المراجعة: ${esc(task.now.bounce_reason || "السبب لسه مش مكتوب")}</div>` : ""}
          <div class="c-task-next">${esc(task.next ? "اللي بعده: " + task.next.title : "")}</div>
          <div class="c-when">${esc(dataUnknown() ? "آخر حدث: مش معروف" : eventLine(act))}</div>
          ${st.growth ? `<div class="c-growth">بيطوّر نفسه: ${esc(st.growth)}</div>` : ""}
        </div>
        <span class="c-state ${act.tone}">${esc(act.label)}</span>
      </div>`;
    }).join("");
    host.querySelectorAll(".card").forEach(el => el.addEventListener("click", () => openSheet(el.dataset.role)));
  }



  /* ---------------- what each department actually produced ---------------- */
  const AR_MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

  function whenAr(iso) {
    const t = Date.parse(iso);
    if (!t) return "";
    const d = new Date(t);
    const h = d.getHours();
    const ampm = h < 12 ? "ص" : "م";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${AR(d.getDate())} ${AR_MONTHS[d.getMonth()]} ${AR(h12)}:${AR(String(d.getMinutes()).padStart(2, "0"))} ${ampm}`;
  }

  function agoAr(t) {
    if (!t) return "";
    const mins = Math.max(0, Math.round((NOW - t) / 60000));
    if (mins < 1) return "دلوقتي";
    if (mins === 1) return "من دقيقة";
    if (mins === 2) return "من دقيقتين";
    if (mins < 60) return `من ${AR(mins)} دقيقة`;
    const hrs = Math.round(mins / 60);
    if (hrs === 1) return "من ساعة";
    if (hrs === 2) return "من ساعتين";
    if (hrs < 24) return `من ${AR(hrs)} ساعات`;
    const days = Math.round(hrs / 24);
    if (days === 1) return "من يوم";
    if (days === 2) return "من يومين";
    return `من ${AR(days)} أيام`;
  }

  function fmtWhen(iso) {
    const t = Date.parse(iso);
    if (!t) return "";
    return `${whenAr(iso)} · ${agoAr(t)}`;
  }

  function accessBadge(x) {
    if (x.access === "login") return `<span class="o-access login">بيفتح بحساب عبدالله</span>`;
    if (x.access === "temp") return `<span class="o-access temp">مؤقت — ينتهي ${esc(x.expires ? whenAr(x.expires) : "")}</span>`;
    if (x.access === "open") return `<span class="o-access open">دليل مفتوح</span>`;
    return "";
  }

  function renderOutputs() {
    const host = document.getElementById("outputs");
    if (!host) return;
    const deps = (currentState.departments || []).filter(d => d && d.name);
    if (!deps.length) { host.innerHTML = ""; return; }
    const deliv = allOutputs();
    const events = Array.isArray(currentState.events) ? currentState.events : [];
    const cards = deps.map(dep => {
      const mine = deliv.filter(x => x && x.dept === dep.id && x.title)
        .sort((x, y) => (Date.parse(y.at) || 0) - (Date.parse(x.at) || 0)).slice(0, 3);
      let rows = mine.map(x => {
        const who = x.by && ROLE_BY_ID[x.by] ? ROLE_BY_ID[x.by].name : (x.byName || "منتج مش مسجل");
        const t = x.link
          ? `<a class="o-what" href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.title)}</a>`
          : `<span class="o-what">${esc(x.title)}</span>`;
        return `<li>${t}<span class="o-meta">${esc(who)} · ${esc(fmtWhen(x.at))}</span>${accessBadge(x)}</li>`;
      }).join("");
      let fromLog = false;
      if (!rows) {
        const ids = deptMembers(dep).map(r => r.id);
        const mineAll = events.filter(e => ids.includes(e.role) && (e.detail || e.task));
        const doneOnly = mineAll.filter(e => e.kind === "done");
        const last = (doneOnly.length ? doneOnly : mineAll)
          .sort((x, y) => (Date.parse(y.at) || 0) - (Date.parse(x.at) || 0)).slice(0, 2);
        rows = last.map(e => `<li><span class="o-what">${esc(e.detail || e.task)}</span><span class="o-when">${esc(fmtWhen(e.at))}</span></li>`).join("");
        fromLog = !!rows;
      }
      const body = dataUnknown()
        ? `<div class="o-none">مش معروف — البيانات مش محدّثة</div>`
        : rows
        ? `<ul class="o-list">${rows}</ul>${fromLog ? `<div class="o-src">من سجل الأحداث</div>` : ""}`
        : `<div class="o-none">مفيش إنتاج متسجل لسه</div>`;
      return `<div class="card o-card">
        <div class="p-top"><span class="p-name">${esc(dep.name)}</span></div>
        ${body}
      </div>`;
    }).join("");
    host.innerHTML = `<h2 class="block-title">آخر إنتاج الأقسام</h2><div class="o-grid">${cards}</div>`;
  }

  /* ---------------- free-tier limits ---------------- */
  function renderResources() {
    const host = document.getElementById("resources");
    if (!host) return;
    const list = currentState.resources || [];
    if (!list.length) { host.innerHTML = ""; return; }
    const items = list.map(r => {
      const pctv = r.percent === null || r.percent === undefined ? null : Number(r.percent);
      const tone = pctv === null ? "none" : pctv >= 100 ? "red" : pctv > 70 ? "amber" : "green";
      const bar = pctv === null ? "" : `<div class="res-bar ${tone}"><i style="width:${Math.min(100, Math.max(2, pctv))}%"></i></div>`;
      const num = pctv === null ? "مش مقاس" : `${AR(Math.round(pctv))}٪`;
      return `<div class="res-row">
        <div class="res-top"><span class="res-name">${esc(r.name)}</span><span class="res-pct ${tone}">${num}</span></div>
        ${r.used ? `<div class="res-use">${esc(r.used)}${r.limit ? " من " + esc(r.limit) : ""}${r.note ? " · " + esc(r.note) : ""}</div>` : (r.note ? `<div class="res-use">${esc(r.note)}</div>` : "")}
        ${bar}
      </div>`;
    }).join("");
    host.innerHTML = `<h2 class="block-title">الخدمات المجانية</h2>
      <div class="card res-card">${items}${currentState.resources_at ? `<div class="res-when">آخر قياس ${esc(currentState.resources_at)}</div>` : ""}</div>`;
  }

  /* ---------------- building ---------------- */
  let openDept = null;

  function deptMembers(dep) {
    const ids = (dep.members && dep.members.length) ? dep.members
      : ROLES.filter(r => r.dept === dep.id).map(r => r.id);
    return ids.filter(id => ROLE_BY_ID[id]).map(id => ROLE_BY_ID[id]);
  }

  function renderBuilding() {
    const host = document.getElementById("building");
    if (!host) return;
    const deps = (currentState.departments || []).filter(d => d && d.name);
    const levels = [];
    deps.forEach(d => (Array.isArray(d.floors) && d.floors.length ? d.floors : [0])
      .forEach(f => levels.push({ level: Number(f) || 0, dep: d })));
    levels.sort((x, y) => y.level - x.level);
    if (!levels.length) { host.innerHTML = `<div class="p-empty">مفيش أقسام متسجلة لسه</div>`; return; }
    host.innerHTML = `<div class="bld-roof"></div>` + levels.map(({ dep }) => {
      const members = deptMembers(dep);
      const ds = deptState(dep);
      const st = ds.tone;
      const peek = members.length ? miniRoom(members) : "";
      const head = dep.head_label ? dep.head_label : roleLabel(dep.head);
      return `<button class="bld-floor ${st}" data-dept="${esc(dep.id)}">
        <span class="bf-peek">${peek || `<i class="bdesk ghost"></i>`}</span>
        <span class="bf-info">
          <b>${esc(dep.name)}</b>
          <span class="bf-meta">${esc(ds.label)} · ${AR(members.length)} موظف</span>
          <span class="bf-head">الرئيس: ${esc(head)}</span>
        </span>
      </button>`;
    }).join("") + `<div class="bld-base"><span class="bld-door"></span></div>`;
    host.querySelectorAll(".bld-floor").forEach(el => el.addEventListener("click", () => openFloor(el.dataset.dept)));
  }

  function openFloor(id) {
    const dep = (currentState.departments || []).find(d => d.id === id);
    if (!dep) return;
    openDept = id;
    document.getElementById("building-wrap").hidden = true;
    document.getElementById("floor-panel").hidden = false;
    const head = dep.head_label ? dep.head_label : roleLabel(dep.head);
    const ds = deptState(dep);
    document.getElementById("floor-head").innerHTML = `
      <div class="fh-top"><span class="p-name">${esc(dep.name)}</span><span class="c-state ${ds.tone}">${esc(ds.label)}</span></div>
      <div class="p-head"><b>الرئيس:</b> ${esc(head)}</div>
      ${dep.now ? `<div class="p-line">${esc(dep.now)}</div>` : ""}
      ${(dep.waiting && dep.waiting.length) ? `<div class="p-wait"><b>${waitHead(dep.waiting.length)}</b><ul class="p-wait-list">${dep.waiting.map(w => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}`;
    const members = deptMembers(dep);
    const sceneHost = document.getElementById("floor-scene");
    if (sceneHost) sceneHost.innerHTML = members.length ? miniRoom(members) : "";
    document.getElementById("floor-room").innerHTML = members.length ? members.map(r => {
      const raw = (currentState.roles || {})[r.id] || {};
      const outs = roleOuts(r.id);
      const act = dataUnknown() ? { tone: "none", label: "مش معروف", at: null, kind: null } : roleActivity(r.id);
      const count = dataUnknown() ? "آخر مخرج: مش معروف" : outLine(r.id);
      const task = roleTask(r.id);
      return `<div class="desk-card ${act.tone}">
        <div class="dc-top"><span class="dc-emoji">${r.emoji}</span><span class="c-state ${act.tone}">${esc(act.label)}</span></div>
        <div class="dc-name">${esc(r.name)}</div>
        <div class="dc-title">${esc(ROLE_DOES[r.id] || r.title)}</div>
        <div class="dc-task">${esc(count)}</div>
        <div class="c-next${(!dataUnknown() && schedLine(r.id).warn) ? " is-warn" : ""}">${esc(dataUnknown() ? "" : schedLine(r.id).text)}</div>
        <div class="c-task${task.now ? "" : " is-empty"}">${esc(task.now ? "شغال على: " + task.now.title : "مفيش مهمة في الطابور")}</div>
        ${task.now && task.now.bounced_by === "review" ? `<div class="c-task" style="color:#b23a2e;font-weight:700">مرجوع من المراجعة: ${esc(task.now.bounce_reason || "السبب لسه مش مكتوب")}</div>` : ""}
        <div class="c-when">${esc(dataUnknown() ? "" : eventLine(act))}</div>
        ${raw.growth ? `<div class="c-growth">بيطوّر نفسه: ${esc(raw.growth)}</div>` : ""}
      </div>`;
    }).join("") : `<div class="p-empty">مفيش موظفين في القسم ده لسه</div>`;
  }

  function closeFloor() {
    openDept = null;
    document.getElementById("floor-panel").hidden = true;
    document.getElementById("building-wrap").hidden = false;
  }

  /* ---------------- meeting room ---------------- */
  function buildMeetingRoom(meeting) {
    const M = { C: Math.cos(Math.PI / 6), S: Math.sin(Math.PI / 6) };
    const q = (x, y, z = 0) => ({ x: (x - y) * M.C, y: (x + y) * M.S - z });
    const Q = (x, y, z = 0) => { const p = q(x, y, z); return `${p.x.toFixed(2)},${p.y.toFixed(2)}`; };
    const bx = (x, y, w, d, h, cols) => {
      const top = [Q(x, y, h), Q(x + w, y, h), Q(x + w, y + d, h), Q(x, y + d, h)].join(" ");
      const right = [Q(x + w, y, 0), Q(x + w, y + d, 0), Q(x + w, y + d, h), Q(x + w, y, h)].join(" ");
      const left = [Q(x, y + d, 0), Q(x + w, y + d, 0), Q(x + w, y + d, h), Q(x, y + d, h)].join(" ");
      return `<polygon points="${left}" fill="${cols.left}"/><polygon points="${right}" fill="${cols.right}"/><polygon points="${top}" fill="${cols.top}"/>`;
    };
    const H = 2.7;
    let g = "";
    // floor + tiles
    g += `<polygon points="${Q(0, 0)} ${Q(4, 0)} ${Q(4, 4)} ${Q(0, 4)}" fill="#efe3d1"/>`;
    for (let i = 1; i < 4; i++) {
      g += `<line x1="${q(i, 0).x}" y1="${q(i, 0).y}" x2="${q(i, 4).x}" y2="${q(i, 4).y}" stroke="#e3d5c0" stroke-width="0.02"/>`;
      g += `<line x1="${q(0, i).x}" y1="${q(0, i).y}" x2="${q(4, i).x}" y2="${q(4, i).y}" stroke="#e3d5c0" stroke-width="0.02"/>`;
    }
    // two walls meeting at the back corner
    g += `<polygon points="${Q(0, 0, 0)} ${Q(4, 0, 0)} ${Q(4, 0, H)} ${Q(0, 0, H)}" fill="#22364f"/>`;
    g += `<polygon points="${Q(0, 0, 0)} ${Q(0, 4, 0)} ${Q(0, 4, H)} ${Q(0, 0, H)}" fill="#1b2c47"/>`;
    g += `<polyline points="${Q(0, 0, H)} ${Q(4, 0, H)}" fill="none" stroke="#3c5478" stroke-width="0.05"/>`;
    g += `<polyline points="${Q(0, 0, H)} ${Q(0, 4, H)}" fill="none" stroke="#31486a" stroke-width="0.05"/>`;
    // board mounted on the right wall (y = 0)
    g += `<polygon points="${Q(0.45, 0, 1.0)} ${Q(3.55, 0, 1.0)} ${Q(3.55, 0, 2.35)} ${Q(0.45, 0, 2.35)}" fill="#16253c"/>`;
    g += `<polygon points="${Q(0.52, 0, 1.06)} ${Q(3.48, 0, 1.06)} ${Q(3.48, 0, 2.29)} ${Q(0.52, 0, 2.29)}" fill="#f7f1e7"/>`;
    const topic = (meeting && meeting.topic) || "مفيش اجتماع";
    const short = topic.length > 24 ? topic.slice(0, 23) + "…" : topic;
    const wb = q(2.0, 0, 1.85);
    g += `<text x="${wb.x.toFixed(2)}" y="${wb.y.toFixed(2)}" text-anchor="middle" font-size="0.115" font-weight="700" fill="#12213a" font-family="Cairo,sans-serif">${esc(short)}</text>`;
    const wb2 = q(2.0, 0, 1.5);
    g += `<text x="${wb2.x.toFixed(2)}" y="${wb2.y.toFixed(2)}" text-anchor="middle" font-size="0.14" font-weight="600" fill="#5b6b83" font-family="Cairo,sans-serif">${esc(meeting ? "بدأ " + relAr(meeting.started_at) : "")}</text>`;
    // table
    g += bx(1.05, 1.05, 1.9, 1.9, 0.5, { top: "#d79a68", right: "#b0713f", left: "#8d5730" });
    // seats
    const seats = [[1.15, 1.15], [2.85, 1.15], [1.15, 2.85], [2.85, 2.85], [2.0, 0.8], [2.0, 3.2]];
    const who = (meeting && meeting.roles) || [];
    const door = q(4.0, 4.0, 0);
    seats.forEach(([sx, sy], i) => {
      const p = q(sx, sy, 0);
      const roleId = who[i];
      const r = roleId ? ROLE_BY_ID[roleId] : null;
      g += `<ellipse cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" rx="0.32" ry="0.17" fill="rgba(0,0,0,.16)"/>`;
      if (r) {
        const dx = (door.x - p.x).toFixed(2), dy = (door.y - p.y).toFixed(2);
        g += `<g class="seat-person" style="transform:translate(${dx}px,${dy}px);opacity:0" data-delay="${i * 180}">`;
        g += `<ellipse cx="${p.x.toFixed(2)}" cy="${(p.y - 0.42).toFixed(2)}" rx="0.25" ry="0.31" fill="${r.shirt}"/>`;
        g += `<circle cx="${p.x.toFixed(2)}" cy="${(p.y - 0.84).toFixed(2)}" r="0.18" fill="${r.skin}"/>`;
        g += `<path d="M${(p.x - 0.19).toFixed(2)},${(p.y - 0.89).toFixed(2)} a0.19,0.19 0 0 1 0.38,0 z" fill="#2a2118" opacity=".9"/>`;
        const ox = Math.sign(sx - 2.0) || 0, oy = Math.sign(sy - 2.0) || 0;
        const lp = q(sx + ox * 0.66, sy + oy * 0.66, 0);
        const lw = 0.17 * r.name.length + 0.36;
        g += `<rect x="${(lp.x - lw / 2).toFixed(2)}" y="${(lp.y - 0.23).toFixed(2)}" width="${lw.toFixed(2)}" height="0.36" rx="0.18" fill="#f7f1e7" opacity=".96"/>`;
        g += `<text x="${lp.x.toFixed(2)}" y="${(lp.y + 0.04).toFixed(2)}" text-anchor="middle" font-size="0.2" font-weight="800" fill="#12213a" font-family="Cairo,sans-serif">${esc(r.name)}</text>`;
        g += `</g>`;
      } else {
        g += `<ellipse cx="${p.x.toFixed(2)}" cy="${(p.y - 0.3).toFixed(2)}" rx="0.21" ry="0.25" fill="none" stroke="#c9b8a4" stroke-width="0.05" stroke-dasharray="0.12 0.1"/>`;
      }
    });
    // visitor chairs
    const guests = [[0.62, 2.0], [3.38, 2.0], [2.0, 3.62]];
    guests.forEach(([gx, gy]) => {
      const gp = q(gx, gy, 0);
      g += `<ellipse cx="${gp.x.toFixed(2)}" cy="${gp.y.toFixed(2)}" rx="0.26" ry="0.14" fill="rgba(0,0,0,.1)"/>`;
      g += `<ellipse cx="${gp.x.toFixed(2)}" cy="${(gp.y - 0.24).toFixed(2)}" rx="0.2" ry="0.24" fill="none" stroke="#b8a48c" stroke-width="0.045" stroke-dasharray="0.1 0.09"/>`;
      g += `<text x="${gp.x.toFixed(2)}" y="${(gp.y + 0.26).toFixed(2)}" text-anchor="middle" font-size="0.15" font-weight="700" fill="#8a7660" font-family="Cairo,sans-serif">زائر</text>`;
    });
    // door mat
    const dm = q(3.55, 3.55, 0.01);
    g += `<ellipse cx="${dm.x.toFixed(2)}" cy="${dm.y.toFixed(2)}" rx="0.3" ry="0.16" fill="#c9b8a4" opacity=".5"/>`;
    return g;
  }

  function animateMeetingWalk() {
    const host = document.getElementById("meeting-room");
    if (!host) return;
    host.querySelectorAll(".seat-person").forEach(g => {
      const delay = Number(g.dataset.delay || 0);
      g.style.transition = "none";
      requestAnimationFrame(() => {
        setTimeout(() => {
          g.style.transition = "transform 1.9s cubic-bezier(.35,.05,.25,1), opacity .5s ease";
          g.style.transform = "translate(0px,0px)";
          g.style.opacity = "1";
        }, delay);
      });
    });
  }

  function renderMeetingRoom() {
    const host = document.getElementById("meeting-room");
    if (!host) return;
    const m = currentState.meeting || null;
    host.innerHTML = `<svg viewBox="-4.6 -3.2 9.2 7" preserveAspectRatio="xMidYMid meet" aria-label="غرفة الاجتماعات">${buildMeetingRoom(m)}</svg>`;
    if (m && (m.roles || []).length) animateMeetingWalk();
    const cap = document.getElementById("meeting-caption");
    if (cap) {
      cap.textContent = m
        ? "اجتماع شغال: " + m.topic + " · بدأ " + relAr(m.started_at)
        : "مفيش اجتماع شغال — لما يتنادى اجتماع هتلاقي اللي حاضرين قاعدين هنا";
    }
  }

  /* ---------------- feed ---------------- */
  function renderFeed() {
    const host = document.getElementById("feed");
    const evs = (currentState.events || []).slice().reverse().slice(0, 60);
    if (!evs.length) {
      host.innerHTML = `<li class="empty">لسه مفيش حركة متسجّلة</li>`;
      return;
    }
    host.innerHTML = evs.map(e => {
      const r = ROLE_BY_ID[e.role] || { name: e.role || "—" };
      const d = e.at ? new Date(e.at) : null;
      const t = d && !isNaN(d) ? timeAr(d) : "";
      const kind = e.kind || "note";
      return `<li>
        <span class="f-time">${esc(t)}</span>
        <div class="f-body">
          <div class="f-title"><span class="f-kind ${esc(kind)}">${esc(KIND_AR[kind] || kind)}</span>${esc(r.name)} — ${esc(e.task || "")}</div>
          ${e.detail ? `<div class="f-detail">${esc(e.detail)}</div>` : ""}
        </div>
      </li>`;
    }).join("");
  }

  /* ---------------- sheet ---------------- */
  function openSheet(id) {
    const role = ROLE_BY_ID[id];
    if (!role) return;
    const st = (currentState.roles || {})[id] || {};
    const act = roleActivity(id);
    const status = role.live ? act.tone : "coming";
    const evs = (currentState.events || []).filter(e => e.role === id).slice().reverse();
    const doneToday = evs.filter(e => e.kind === "done" && e.at && new Date(e.at).toDateString() === new Date().toDateString()).length;
    const startedToday = evs.filter(e => e.kind === "start" && e.at && new Date(e.at).toDateString() === new Date().toDateString()).length;

    const prog = Math.max(0, Math.min(100, Number(st.progress) || 0));
    const body = document.getElementById("sheet-body");
    body.innerHTML = `
      <div class="sh-head">
        <div class="sh-avatar">${role.emoji}</div>
        <div class="sh-titles">
          <h2 class="sh-name" id="sheet-name">${esc(role.name)}</h2>
          <p class="sh-role">${esc(role.title)}</p>
        </div>
        <button class="sh-close" id="sheet-close" aria-label="قفل">✕</button>
      </div>
      <span class="sh-state ${status}">${esc(role.live ? act.label : "قادم")}</span>
      <div class="sh-task">
        <h3>${status === "coming" ? "الحالة" : "آخر مخرج مسجل"}</h3>
        <p>${esc(status === "coming" ? "الدور ده لسه مش مفتوح" : (act.out ? act.out.title : "مفيش مخرج مسجل باسمه"))}</p>
        ${act.out && act.out.link ? `<div class="sh-detail"><a href="${esc(act.out.link)}" target="_blank" rel="noopener">${esc(act.out.link.replace(/^https?:\/\//, "").slice(0, 60))}</a></div>` : ""}
        <div class="sh-detail">${esc(status === "coming" ? "" : schedLine(id).text)}</div>
      </div>
      <div class="sh-stats">
        <div class="stat"><b>${startedToday}</b><span>مهام بدأت النهاردة</span></div>
        <div class="stat"><b>${doneToday}</b><span>خلصت النهاردة</span></div>
        <div class="stat"><b>${st.updated_at ? esc(relAr(st.updated_at)) : "—"}</b><span>آخر تحديث</span></div>
      </div>
      ${(role.live ? backlogQueue(id).filter(inReview) : []).length ? `<p class="sh-sub">في المراجعة</p>
      <ul class="timeline">
        ${backlogQueue(id).filter(inReview).slice(0, 3).map(t => `<li><div class="tl-title">${esc(t.title)} <span style="color:#b23a2e;font-weight:700">· ${esc(taskStatusAr(t))}</span></div></li>`).join("")}
      </ul>` : ""}
      <p class="sh-sub">الطابور</p>
      <ul class="timeline">
        ${(role.live ? queueFirst(id).slice(0, 4) : []).map(t => `<li>
          <div class="tl-title">${esc(t.title)}${t.priority ? ` <span style="color:#b23a2e;font-weight:700">· ${esc(t.priority)}</span>` : ""}</div>
          ${t.bounced_by === "review" ? `<div class="tl-detail" style="color:#b23a2e;font-weight:700">مرجوع من المراجعة: ${esc(t.bounce_reason || "السبب لسه مش مكتوب")}</div>` : ""}
          ${(t.acceptance || []).length ? `<div class="tl-detail">${esc((t.acceptance || []).slice(0, 2).join(" · "))}</div>` : ""}
        </li>`).join("") || `<li><div class="tl-title" style="color:#7b8798;font-weight:600">مفيش مهمة في الطابور</div></li>`}
      </ul>
      <p class="sh-sub">تاريخ الشغل</p>
      <ul class="timeline">
        ${evs.length ? evs.slice(0, 25).map(e => {
          const d = e.at ? new Date(e.at) : null;
          const t = d && !isNaN(d) ? timeAr(d) : "";
          return `<li class="k-${esc(e.kind || "note")}">
            <div class="tl-time">${esc(t)} · ${esc(KIND_AR[e.kind] || e.kind || "")}</div>
            <div class="tl-title">${esc(e.task || "")}</div>
            ${e.detail ? `<div class="tl-detail">${esc(e.detail)}</div>` : ""}
          </li>`;
        }).join("") : `<li><div class="tl-title" style="color:#7b8798;font-weight:600">لسه مفيش تاريخ</div></li>`}
      </ul>`;
    document.getElementById("sheet-close").addEventListener("click", closeSheet);
    document.getElementById("backdrop").hidden = false;
    const sheet = document.getElementById("sheet");
    sheet.classList.add("is-open");
    sheet.setAttribute("aria-hidden", "false");
  }

  function closeSheet() {
    const sheet = document.getElementById("sheet");
    sheet.classList.remove("is-open");
    sheet.setAttribute("aria-hidden", "true");
    document.getElementById("backdrop").hidden = true;
  }

  /* ---------------- loop ---------------- */
  let sceneBuilt = false;

  function animateOfficeWalk() {
    const svg = document.getElementById("scene");
    svg.querySelectorAll("g.person.away").forEach((g, i) => {
      const box = g.getBBox();
      const dx = 150 - box.x, dy = 110 - box.y;
      g.style.transition = "none";
      g.style.transform = "translate(0px,0px)";
      g.style.opacity = "1";
      requestAnimationFrame(() => {
        setTimeout(() => {
          g.style.transition = "transform 2.2s cubic-bezier(.35,.05,.25,1), opacity 1.4s ease";
          g.style.transform = `translate(${dx.toFixed(0)}px,${dy.toFixed(0)}px)`;
          g.style.opacity = "0";
        }, 120 + i * 160);
      });
    });
  }

  function animateReturn() {
    const svg = document.getElementById("scene");
    svg.querySelectorAll("g.person.returning").forEach((g, i) => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          g.style.transition = "transform 2s cubic-bezier(.35,.05,.25,1), opacity .9s ease";
          g.style.transform = "translate(0px,0px)";
          g.style.opacity = "1";
        }, 80 + i * 140);
      });
    });
    if (returningRoles.length) setTimeout(() => { returningRoles = []; }, 3200);
  }

  function renderAll() {
    NOW = Date.now();
    const sceneEl = document.getElementById("scene");
    sceneEl.innerHTML = buildScene();
    applyViewBox(sceneEl);
    sceneBuilt = true;
    animateOfficeWalk();
    animateReturn();
    renderBubbles();
    renderHeader();
    renderRoster();
    renderTeam();
    renderDepartments();
    renderDecisions();
    renderResources();
    renderOutputs();
    renderBuilding();
    if (openDept) openFloor(openDept);
    renderFeed();
    renderMeetingRoom();
    const stamp = document.getElementById("stamp");
    stamp.textContent = currentState.updated_at
      ? "النسخة المحفوظة " + agoAr(Date.parse(currentState.updated_at)) + " (" + whenAr(currentState.updated_at) + ")"
      : "مفيش نسخة محفوظة";
    if (focusId) renderFocusCard();
  }

  function setLive(label, cls) {
    const live = document.getElementById("live");
    live.classList.remove("is-error", "is-stale");
    if (cls) live.classList.add(cls);
    document.getElementById("live-label").textContent = label;
  }

  function showBar(text) {
    const bar = document.getElementById("stale-bar");
    document.getElementById("stale-text").textContent = text;
    bar.hidden = false;
  }
  function hideBar() {
    document.getElementById("stale-bar").hidden = true;
  }

  async function tick() {
    try {
      await loadBacklog();
      await loadIssues();
      const got = await fetchState();
      const data = got.data;
      const prevMeeting = currentState.meeting;
      DATA_FRESH = (got.via === "api" || got.via === "raw");
      currentState = {
        roles: data.roles || {},
        events: Array.isArray(data.events) ? data.events : [],
        meeting: data.meeting || null,
        departments: Array.isArray(data.departments) ? data.departments : [],
        resources: Array.isArray(data.resources) ? data.resources : [],
        deliverables: Array.isArray(data.deliverables) ? data.deliverables : [],
        resources_at: data.resources_at || null,
        updated_at: data.updated_at || null,
        role_names: data.role_names || {}
      };
      writeCache(currentState);
      lastGood = Date.now();
      lastGoodAt = currentState.updated_at;
      /* api وraw الاتنين بيقروا من main — نفس مصدر الحقيقة. الفرق إن raw عليه كاش دقايق.
         البانر يظهر بس لو البيانات نفسها أقدم من ٦ ساعات. */
      const DATA_OLD_MIN = 6 * 60;
      const dataAgeMin = lastGoodAt ? (Date.now() - Date.parse(lastGoodAt)) / 60000 : null;
      if (dataAgeMin !== null && dataAgeMin > DATA_OLD_MIN) {
        setLive("قديم", "is-stale");
        showBar("البيانات أقدم من ٦ ساعات — آخر تحديث " + relAr(lastGoodAt) + ". حد من الفريق لازم يشغّل دورة.");
      } else {
        setLive("لايف", "");
        hideBar();
      }
      const nextMeeting = data.meeting || null;
      if (prevMeeting && (prevMeeting.roles || []).length && !nextMeeting) {
        returningRoles = (prevMeeting.roles || []).slice();
      }
      const sig = JSON.stringify({ r: data.roles || {}, m: nextMeeting, e: (data.events || []).length, i: ISSUE_OUTS.length, d: (currentState.deliverables || []).length });
      if (sig !== lastSig) { lastSig = sig; renderAll(); }
      else { renderHeader(); }
    } catch (err) {
      DATA_FRESH = false;
      renderAll();
      if (lastGood || lastGoodAt) {
        setLive("مش متاح", "is-error");
        showBar("مش قادر أجيب الحالة دلوقتي — اللي قدامك آخر نسخة محفوظة (" + relAr(lastGoodAt) + ")");
      } else {
        setLive("مش متاح", "is-error");
        showBar("مش قادر أجيب حالة المكتب — دوس «حدّث» تاني");
        document.getElementById("summary").textContent = "مفيش بيانات";
      }
    }
  }

  /* ---------------- init ---------------- */
  function init() {
    document.querySelectorAll(".tab").forEach(t => {
      t.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach(x => {
          x.classList.toggle("is-active", x === t);
          x.setAttribute("aria-selected", x === t ? "true" : "false");
        });
        const v = t.dataset.view;
        document.getElementById("view-office").classList.toggle("is-active", v === "office");
        document.getElementById("view-meeting").classList.toggle("is-active", v === "meeting");
        document.getElementById("view-building").classList.toggle("is-active", v === "building");
      });
    });
    document.getElementById("backdrop").addEventListener("click", closeSheet);
    document.getElementById("floor-back").addEventListener("click", closeFloor);

    document.getElementById("reset-view").addEventListener("click", () => setFocus(null));
    document.getElementById("scene").addEventListener("click", ev => {
      const g = ev.target.closest("g[data-role]");
      if (g) setFocus(g.dataset.role);
      else setFocus(null);
    });

    const cached = readCache();
    if (cached) {
      currentState = cached;
      DATA_FRESH = true;   /* dated records render truthfully from cache; the bar says it is a saved copy */
      lastGoodAt = cached.updated_at || null;
      renderAll();
      showBar("بتعرض آخر نسخة محفوظة — بيتحدّث…");
    } else {
      renderAll();
    }
    tick();
    setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - lastGood > 30000) tick();
    });
    const live = document.getElementById("live");
    live.style.cursor = "pointer";
    live.addEventListener("click", tick);
    document.getElementById("stale-refresh").addEventListener("click", tick);
    setInterval(() => {
      NOW = Date.now();
      if (currentState.updated_at) {
        document.getElementById("stamp").textContent =
          "النسخة المحفوظة " + agoAr(Date.parse(currentState.updated_at)) + " (" + whenAr(currentState.updated_at) + ")";
      }
    }, 20000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
