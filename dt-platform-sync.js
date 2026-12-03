// ============================================================================
// DT Edu — Unified Platform Sync Engine (dt-platform-sync.js)
// Covers:
//  1) Class Management (Admin-only create; auto class selector ONLY if >1 class)
//  2) Live 20-Student Attendance synced to SchoolDB.classAttendance & 3D Classroom
//  3) Teacher Course Content Manager (Upload/Edit/Delete + Uploader Meta + Dedupe)
//  4) Unified Student Progress & Uploaded Content View (Honest No-Data state)
//  5) Cross-Account Messaging Hub (Unread badges, newest-first sort, mark-as-read)
// ============================================================================
(function() {
  const PAGE = (window.location.pathname.split('/').pop() || '').split('?')[0];
  function getUser() {
    try { return JSON.parse(localStorage.getItem('currentUser') || 'null'); } catch (e) { return null; }
  }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function toast(type, msg) {
    if (window.showToast) window.showToast(type, msg);
    else alert(msg);
  }

  function injectHelperStyles() {
    if (document.getElementById('dt-sync-styles')) return;
    const st = document.createElement('style');
    st.id = 'dt-sync-styles';
    st.textContent = `
      .dt-sync-overlay{position:fixed;inset:0;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);z-index:2600;display:none;align-items:center;justify-content:center;padding:16px;direction:rtl;}
      .dt-sync-overlay.open{display:flex;}
      .dt-sync-box{background:#fff;color:#0f172a;width:760px;max-width:96vw;max-height:88vh;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,0.35);}
      body.dark-mode .dt-sync-box{background:#1e293b;color:#f1f5f9;border:1px solid #334155;}
      .dt-sync-head{background:linear-gradient(135deg,#0a325c,#4a6cf7);color:#fff;padding:15px 20px;display:flex;justify-content:space-between;align-items:center;}
      .dt-sync-head h3{margin:0;font-size:16.5px;}
      .dt-sync-close{background:rgba(255,255,255,0.2);border:none;color:#fff;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:18px;}
      .dt-sync-body{padding:18px 20px;overflow-y:auto;flex:1;}
      .dt-sync-foot{padding:12px 20px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;gap:10px;background:#f8fafc;}
      body.dark-mode .dt-sync-foot{background:#0f172a;border-color:#334155;}
      .dt-pill-btn{background:#4a6cf7;color:#fff;border:none;padding:9px 16px;border-radius:10px;font-weight:700;cursor:pointer;font-size:13px;}
      .dt-pill-btn.green{background:#00b894;}
      .dt-pill-btn.red{background:#ef4444;}
      .dt-pill-btn.gray{background:#64748b;}
      .dt-att-row{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #e2e8f0;gap:10px;}
      body.dark-mode .dt-att-row{border-color:#334155;}
      .dt-att-radios{display:flex;gap:8px;}
      .dt-att-radios label{display:flex;align-items:center;gap:4px;font-size:12.5px;cursor:pointer;padding:4px 9px;border-radius:8px;border:1px solid #cbd5e1;}
      .dt-sync-card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px;margin:18px 0;box-shadow:0 4px 16px rgba(15,23,42,0.05);direction:rtl;}
      body.dark-mode .dt-sync-card{background:#1e293b;border-color:#334155;color:#f1f5f9;}
      .dt-sync-table{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px;}
      .dt-sync-table th,.dt-sync-table td{padding:9px 10px;border-bottom:1px solid #e2e8f0;text-align:right;}
      body.dark-mode .dt-sync-table th,body.dark-mode .dt-sync-table td{border-color:#334155;}
      .dt-sync-table th{background:rgba(74,108,247,0.08);font-weight:700;}
      .dt-msg-hub{display:grid;grid-template-columns:280px 1fr;gap:14px;min-height:380px;}
      @media(max-width:768px){.dt-msg-hub{grid-template-columns:1fr;}}
      .dt-msg-threads{border:1px solid #e2e8f0;border-radius:12px;overflow-y:auto;max-height:420px;}
      .dt-thread-item{padding:10px 12px;border-bottom:1px solid #e2e8f0;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;}
      .dt-thread-item:hover,.dt-thread-item.active{background:rgba(74,108,247,0.1);}
      .dt-msg-pane{border:1px solid #e2e8f0;border-radius:12px;display:flex;flex-direction:column;max-height:420px;}
      .dt-msg-list{flex:1;padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;}
      .dt-bubble{padding:8px 12px;border-radius:12px;max-width:80%;font-size:13px;line-height:1.55;}
      .dt-bubble.me{align-self:flex-start;background:#4a6cf7;color:#fff;}
      .dt-bubble.them{align-self:flex-end;background:#e2e8f0;color:#0f172a;}
    `;
    document.head.appendChild(st);
  }

  // =========================================================================
  // 1. CLASS MANAGEMENT (Admin-only Add Class + Smart Classroom Selector)
  // =========================================================================
  async function initClassManagementAndPicker() {
    if (!window.db || !window.db.classes) return;
    const u = getUser();

    // Intercept classroom.html links: ONLY show picker if >1 class exists!
    document.querySelectorAll('a[href="classroom.html"], a[href="interactive-classroom.html"]').forEach(link => {
      if (link.dataset.dtClassHooked) return;
      link.dataset.dtClassHooked = '1';
      link.addEventListener('click', async function(ev) {
        try {
          const classes = await window.db.classes.toArray();
          if (classes.length <= 1) {
            // Single class -> open directly without unnecessary prompt
            const cid = classes[0] ? classes[0].id : 1;
            ev.preventDefault();
            window.location.href = `classroom.html?classId=${cid}`;
            return;
          }
          ev.preventDefault();
          openClassPickerModal(classes);
        } catch (e) {}
      });
    });

    // Admin-only: Add Class Management bar on admin-dashboard.html & admin-users.html
    if (u && u.type === 'admin' && (PAGE === 'admin-dashboard.html' || PAGE === 'admin-users.html')) {
      const main = document.querySelector('.main-content');
      if (main && !document.getElementById('dt-admin-classes-card')) {
        const card = document.createElement('div');
        card.id = 'dt-admin-classes-card';
        card.className = 'dt-sync-card';
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <h3 style="margin:0 0 4px;font-size:16px;">🏫 إدارة الفصول الدراسية (صلاحية المدير فقط)</h3>
              <span id="dt-classes-summary" style="font-size:13px;color:#64748b;">جاري تحميل الفصول...</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input id="dt-new-class-name" type="text" placeholder="اسم الفصل الجديد (مثل: الصف الأول - ب)" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:9px;min-width:230px;">
              <button id="dt-add-class-btn" class="dt-pill-btn green">➕ إضافة فصل جديد</button>
            </div>
          </div>
          <div id="dt-classes-list" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;"></div>
        `;
        main.appendChild(card);

        const renderClasses = async () => {
          const classes = await window.db.classes.toArray();
          const students = await window.getUnifiedStudents();
          document.getElementById('dt-classes-summary').textContent =
            `إجمالي الفصول: ${classes.length} | إجمالي الطلاب المسجلين فعليًا: ${students.length} طالبًا`;
          document.getElementById('dt-classes-list').innerHTML = classes.map(c =>
            `<span style="background:rgba(74,108,247,0.12);color:#1d4ed8;padding:6px 12px;border-radius:10px;font-size:12.5px;font-weight:700;">${c.name} (ID: ${c.id})</span>`
          ).join('');
        };
        renderClasses();

        document.getElementById('dt-add-class-btn').addEventListener('click', async () => {
          const inp = document.getElementById('dt-new-class-name');
          const name = (inp.value || '').trim();
          if (!name) { toast('error', 'يرجى إدخال اسم الفصل الجديد.'); return; }
          await window.db.classes.add({ name, grade: name, createdBy: u.name || 'المدير', createdAt: new Date().toISOString() });
          inp.value = '';
          toast('success', `تم إضافة الفصل "${name}" بنجاح وسيظهر تلقائيًا في قوائم الاختيار.`);
          renderClasses();
        });
      }
    }
  }

  function openClassPickerModal(classes) {
    let ov = document.getElementById('dt-class-picker-ov');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'dt-class-picker-ov';
    ov.className = 'dt-sync-overlay open';
    ov.innerHTML = `
      <div class="dt-sync-box" style="width:440px;">
        <div class="dt-sync-head"><h3>اختر الفصل التفاعلي</h3><button class="dt-sync-close">&times;</button></div>
        <div class="dt-sync-body" style="display:flex;flex-direction:column;gap:10px;">
          ${classes.map(c => `<button class="dt-pill-btn" data-cid="${c.id}" style="width:100%;text-align:right;">🏫 ${c.name}</button>`).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector('.dt-sync-close').addEventListener('click', () => ov.remove());
    ov.querySelectorAll('[data-cid]').forEach(btn => {
      btn.addEventListener('click', () => { window.location.href = `classroom.html?classId=${btn.dataset.cid}`; });
    });
  }

  // =========================================================================
  // 2. LIVE 20-STUDENT ATTENDANCE LINKED TO 3D CLASSROOM (teacher-dashboard)
  // =========================================================================
  async function initTeacherAttendanceSync() {
    if (PAGE !== 'teacher-dashboard.html' || !window.db || !window.db.classAttendance) return;
    const main = document.querySelector('.main-content');
    if (!main || document.getElementById('dt-live-attendance-card')) return;

    const u = getUser() || { name: 'المعلم', type: 'teacher' };
    const card = document.createElement('div');
    card.id = 'dt-live-attendance-card';
    card.className = 'dt-sync-card';
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h3 style="margin:0 0 4px;font-size:16.5px;">✅ كشف الحضور اليومي المرتبط بالفصل التفاعلي (Digital Twin)</h3>
          <div id="dt-att-live-summary" style="font-size:13px;color:#059669;font-weight:700;">جاري تحميل كشف الطلاب...</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input id="dt-att-date" type="date" value="${todayISO()}" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;">
          <button id="dt-open-att-btn" class="dt-pill-btn">📋 فتح كشف الحضور (20 طالبًا)</button>
        </div>
      </div>
    `;
    main.insertBefore(card, main.children[1] || main.firstChild);

    async function refreshSummary() {
      const dateStr = document.getElementById('dt-att-date').value || todayISO();
      const students = await window.getUnifiedStudents(1);
      const recs = await window.db.classAttendance.where('date').equals(dateStr).toArray();
      const map = {};
      recs.forEach(r => { map[r.studentKey] = r.status; });
      let present = 0, absent = 0, late = 0;
      students.forEach(s => {
        const st = map[s.key] || 'present';
        if (st === 'absent') absent++;
        else if (st === 'late') late++;
        else present++;
      });
      const totalAtt = students.length || 20;
      const attended = present + late;
      const pct = Math.round((attended / totalAtt) * 100);
      const el = document.getElementById('dt-att-live-summary');
      if (el) el.textContent = `تاريخ ${dateStr}: حاضر ${present} | متأخر ${late} | غائب ${absent} — نسبة الحضور الفعلية: ${pct}% (${attended}/${totalAtt} طالبًا)`;

      // Sync teacher-dashboard top KPI & Attendance Card progress bar to REAL attendance!
      const attValEl = document.getElementById('attendance-value');
      if (attValEl) attValEl.textContent = `${pct}%`;
      const attCard = document.getElementById('teacher-students-card')?.closest('.dashboard-card');
      if (attCard) {
        const fill = attCard.querySelector('.progress-fill');
        if (fill) fill.style.width = `${pct}%`;
        attCard.querySelectorAll('p, div, span').forEach(node => {
          if (node.children.length === 0 && node.textContent && node.textContent.includes('نسبة الحضور')) {
            node.textContent = `نسبة الحضور المسجلة: ${pct}% (${attended}/${totalAtt} طالبًا)`;
          }
        });
      }
    }
    refreshSummary();
    document.getElementById('dt-att-date').addEventListener('change', refreshSummary);

    
    // Wire the existing "تسجيل الحضور اليوم" button directly to the 20-student Digital Twin Attendance Modal
    window.openAttendanceModal = function() {
      const btn = document.getElementById('dt-open-att-btn');
      if (btn) btn.click();
    };

    document.getElementById('dt-open-att-btn').addEventListener('click', async () => {
      const dateStr = document.getElementById('dt-att-date').value || todayISO();
      const students = await window.getUnifiedStudents(1);
      const recs = await window.db.classAttendance.where('date').equals(dateStr).toArray();
      const map = {};
      recs.forEach(r => { map[r.studentKey] = r.status; });

      let ov = document.getElementById('dt-att-modal-ov');
      if (ov) ov.remove();
      ov = document.createElement('div');
      ov.id = 'dt-att-modal-ov';
      ov.className = 'dt-sync-overlay open';
      ov.innerHTML = `
        <div class="dt-sync-box">
          <div class="dt-sync-head">
            <h3>📋 كشف حضور الفصل (${dateStr}) — مرتبط مباشرة بمقاعد الفصل ثلاثي الأبعاد</h3>
            <button class="dt-sync-close">&times;</button>
          </div>
          <div class="dt-sync-body" id="dt-att-rows-wrap">
            ${students.map((s, idx) => {
              const cur = map[s.key] || 'present';
              return `<div class="dt-att-row" data-skey="${s.key}" data-sname="${s.name}">
                <strong>${idx + 1}. ${s.name}</strong>
                <div class="dt-att-radios">
                  <label><input type="radio" name="att_${s.key}" value="present" ${cur==='present'?'checked':''}> حاضر</label>
                  <label><input type="radio" name="att_${s.key}" value="late" ${cur==='late'?'checked':''}> متأخر</label>
                  <label><input type="radio" name="att_${s.key}" value="absent" ${cur==='absent'?'checked':''}> غائب</label>
                </div>
              </div>`;
            }).join('')}
          </div>
          <div class="dt-sync-foot">
            <span style="font-size:12px;color:#64748b;">الطالب المسجّل «غائب» يظهر مقعده فارغًا فورًا داخل الفصل التفاعلي.</span>
            <button id="dt-save-att-btn" class="dt-pill-btn green">💾 حفظ الحضور وتحديث الفصل</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      ov.querySelector('.dt-sync-close').addEventListener('click', () => ov.remove());

      document.getElementById('dt-save-att-btn').addEventListener('click', async () => {
        const rows = ov.querySelectorAll('.dt-att-row');
        const liveMap = {};
        const nowIso = new Date().toISOString();
        // Replace records for this date & classId=1
        const oldRecs = await window.db.classAttendance.where('date').equals(dateStr).toArray();
        if (oldRecs.length) await window.db.classAttendance.bulkDelete(oldRecs.map(r => r.id));

        const toInsert = [];
        rows.forEach(row => {
          const skey = row.dataset.skey;
          const sname = row.dataset.sname;
          const sel = row.querySelector(`input[name="att_${skey}"]:checked`);
          const status = sel ? sel.value : 'present';
          liveMap[skey] = { studentName: sname, status, date: dateStr, teacherName: u.name || 'المعلم' };
          toInsert.push({ date: dateStr, classId: 1, studentKey: skey, studentName: sname, status, teacherName: u.name || 'المعلم', updatedAt: nowIso });
        });
        await window.db.classAttendance.bulkAdd(toInsert);
        try { localStorage.setItem('dt_live_attendance_latest', JSON.stringify({ date: dateStr, classId: 1, map: liveMap, updatedAt: nowIso })); } catch(e){}
        ov.remove();
        refreshSummary();
        toast('success', 'تم حفظ الحضور وتحديث مقاعد الفصل التفاعلي والإحصائيات بنجاح!');
      });
    });
  }

  // =========================================================================
  // 3. TEACHER COURSE CONTENT MANAGER (Upload/Edit/Delete + Uploader Meta)
  // =========================================================================
  async function initCourseContentManager() {
    if (PAGE !== 'teacher-courses.html' || !window.db || !window.db.courseContent) return;
    const u = getUser() || { name: 'المعلم', email: 'teacher@dtedu.edu', type: 'teacher' };

    // Intercept all "إدارة المحتوى" buttons cleanly
    document.querySelectorAll('[id$="-manage"]').forEach(span => {
      const btn = span.closest('button') || span;
      if (btn.dataset.dtContentBound) return;
      btn.dataset.dtContentBound = '1';
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const courseMap = { 'math-manage':'الرياضيات', 'science-manage':'العلوم', 'arabic-manage':'اللغة العربية', 'english-manage':'اللغة الإنجليزية', 'history-manage':'التاريخ' };
        const courseName = courseMap[span.id] || 'المقرر الدراسي';
        openCourseContentModal(courseName, u);
      }, true);
    });
  }

  async function openCourseContentModal(courseName, u) {
    let ov = document.getElementById('dt-content-mgr-ov');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'dt-content-mgr-ov';
    ov.className = 'dt-sync-overlay open';
    ov.innerHTML = `
      <div class="dt-sync-box">
        <div class="dt-sync-head">
          <h3>📁 إدارة المحتوى — ${courseName}</h3>
          <button class="dt-sync-close">&times;</button>
        </div>
        <div class="dt-sync-body">
          <div style="background:rgba(74,108,247,0.06);padding:14px;border-radius:12px;margin-bottom:14px;">
            <h4 style="margin:0 0 10px;font-size:14px;">➕ رفع ملف أو فيديو جديد</h4>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <input id="dt-c-title" type="text" placeholder="عنوان الملف / الدرس" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
              <select id="dt-c-type" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
                <option value="ملف تعليمي">ملف تعليمي (PDF / Doc)</option>
                <option value="فيديو شرح">فيديو شرح</option>
                <option value="نشاط / واجب">نشاط / واجب</option>
              </select>
            </div>
            <div style="display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap;">
              <input id="dt-c-file" type="file" style="flex:1;">
              <button id="dt-c-upload-btn" class="dt-pill-btn green">⬆️ رفع وحفظ</button>
            </div>
            <div id="dt-c-status" style="font-size:12px;margin-top:6px;font-weight:700;"></div>
          </div>
          <h4 style="margin:0 0 8px;font-size:14px;">📚 الملفات المرفوعة سابقًا لهذا المقرر</h4>
          <div id="dt-c-list">جاري التحميل...</div>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector('.dt-sync-close').addEventListener('click', () => ov.remove());

    async function renderList() {
      const items = await window.db.courseContent.where('courseName').equals(courseName).toArray();
      const listEl = document.getElementById('dt-c-list');
      if (!items.length) {
        listEl.innerHTML = '<p style="color:#64748b;font-size:13px;">لا توجد ملفات مرفوعة لهذا المقرر بعد.</p>';
        return;
      }
      listEl.innerHTML = `<table class="dt-sync-table">
        <thead><tr><th>العنوان</th><th>النوع</th><th>اسم الملف</th><th>الرافع / الحساب</th><th>تاريخ الرفع</th><th>إجراءات</th></tr></thead>
        <tbody>
          ${items.map(it => `<tr>
            <td><strong>${it.title}</strong></td>
            <td>${it.type}</td>
            <td>${it.fileName || '—'}</td>
            <td>${it.uploaderName}<br><small style="color:#64748b;">${it.uploaderAccount || ''}</small></td>
            <td>${new Date(it.uploadedAt).toLocaleString('ar-EG')}</td>
            <td style="white-space:nowrap;">
              <button class="dt-pill-btn" data-edit="${it.id}" style="padding:4px 9px;font-size:11.5px;">تعديل</button>
              <button class="dt-pill-btn red" data-del="${it.id}" style="padding:4px 9px;font-size:11.5px;">حذف</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>`;

      listEl.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.dataset.edit);
          const item = await window.db.courseContent.get(id);
          if (!item) return;
          const newTitle = prompt('تعديل عنوان المحتوى:', item.title);
          if (newTitle && newTitle.trim()) {
            await window.db.courseContent.update(id, { title: newTitle.trim(), updatedAt: new Date().toISOString() });
            toast('success', 'تم تعديل بيانات المحتوى بنجاح.');
            renderList();
          }
        });
      });

      listEl.querySelectorAll('[data-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.dataset.del);
          if (!confirm('هل أنت متأكد من حذف هذا المحتوى نهائيًا؟')) return;
          await window.db.courseContent.delete(id);
          toast('info', 'تم حذف المحتوى بنجاح.');
          renderList();
        });
      });
    }
    renderList();

    document.getElementById('dt-c-upload-btn').addEventListener('click', async () => {
      const title = (document.getElementById('dt-c-title').value || '').trim();
      const type = document.getElementById('dt-c-type').value;
      const fileInp = document.getElementById('dt-c-file');
      const statusEl = document.getElementById('dt-c-status');
      const file = fileInp.files && fileInp.files[0];

      if (!title) { statusEl.style.color = '#ef4444'; statusEl.textContent = '❌ يرجى إدخال عنوان للملف أو الدرس.'; return; }
      const fileName = file ? file.name : (title + '.pdf');

      // Prevent duplicate files in same course
      const existing = await window.db.courseContent.where('courseName').equals(courseName).toArray();
      if (existing.some(x => x.fileName === fileName && x.title === title)) {
        statusEl.style.color = '#f59e0b';
        statusEl.textContent = '⚠️ هذا الملف مرفوع مسبقًا بنفس العنوان في هذا المقرر (تم منع التكرار).';
        return;
      }

      statusEl.style.color = '#2563eb';
      statusEl.textContent = '⏳ جاري رفع وحفظ الملف...';
      try {
        await window.db.courseContent.add({
          courseName, classId: 1, title, type, fileName,
          fileSize: file ? file.size : 0,
          uploaderName: u.name || 'المعلم',
          uploaderAccount: u.email || u.username || u.type || 'teacher',
          uploadedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        document.getElementById('dt-c-title').value = '';
        fileInp.value = '';
        statusEl.style.color = '#059669';
        statusEl.textContent = '✅ تم رفع الملف وحفظ بيانات الرافع بنجاح!';
        toast('success', `تم رفع "${title}" بنجاح!`);
        renderList();
      } catch (err) {
        statusEl.style.color = '#ef4444';
        statusEl.textContent = '❌ فشل الرفع: ' + err.message;
      }
    });
  }

  // =========================================================================
  // 4. UNIFIED REAL PROGRESS REPORT (teacher-progress.html & student-progress.html)
  // =========================================================================
  async function initUnifiedProgressView() {
    if ((PAGE !== 'teacher-progress.html' && PAGE !== 'student-progress.html') || !window.db) return;
    const main = document.querySelector('.main-content');
    if (!main || document.getElementById('dt-unified-progress-card')) return;

    const students = await window.getUnifiedStudents(1);
    const levels = window.db.studentLevels ? await window.db.studentLevels.toArray() : [];
    const contents = window.db.courseContent ? await window.db.courseContent.toArray() : [];
    const attAll = window.db.classAttendance ? await window.db.classAttendance.toArray() : [];

    const levelMap = {};
    levels.forEach(l => { levelMap[l.studentKey] = l; });

    const card = document.createElement('div');
    card.id = 'dt-unified-progress-card';
    card.className = 'dt-sync-card';
    card.innerHTML = `
      <h3 style="margin:0 0 6px;font-size:16.5px;">📈 سجل التقدم الدراسي الموحد (مرتبط بالفصل التفاعلي والحضور والمقررات)</h3>
      <p style="margin:0 0 12px;font-size:12.5px;color:#64748b;">يعرض فقط البيانات الفعلية المسجلة بواسطة المعلم؛ وتظهر «لا توجد بيانات مسجلة بعد» في حال عدم إدخال تقييم للطالب.</p>
      <div style="overflow-x:auto;">
        <table class="dt-sync-table">
          <thead><tr><th>#</th><th>اسم الطالب</th><th>المستوى الدراسي</th><th>الأداء / الدرجة</th><th>نسبة التقدم</th><th>ملاحظات المعلم</th><th>آخر تحديث</th></tr></thead>
          <tbody>
            ${students.map((s, idx) => {
              const lv = levelMap[s.key];
              if (!lv) {
                return `<tr><td>${idx+1}</td><td><strong>${s.name}</strong></td><td colspan="5" style="color:#94a3b8;">لا توجد بيانات مسجلة بعد — يمكن إدخالها من الفصل التفاعلي</td></tr>`;
              }
              return `<tr>
                <td>${idx+1}</td>
                <td><strong>${s.name}</strong></td>
                <td>${lv.level || '—'}</td>
                <td>${lv.performanceScore != null ? lv.performanceScore + '/100' : '—'} ${lv.grade ? '(' + lv.grade + ')' : ''}</td>
                <td>${lv.progressScore != null ? lv.progressScore + '%' : '—'}</td>
                <td>${lv.notes || '—'}</td>
                <td>${lv.updatedBy || ''} • ${lv.updatedAt ? new Date(lv.updatedAt).toLocaleDateString('ar-EG') : ''}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <h4 style="margin:16px 0 6px;font-size:14.5px;">📂 المحتوى والملفات التعليمية المرفوعة في المقررات (${contents.length})</h4>
      ${contents.length ? `<table class="dt-sync-table"><thead><tr><th>المقرر</th><th>العنوان</th><th>النوع</th><th>الرافع</th><th>التاريخ</th></tr></thead><tbody>${contents.map(c => `<tr><td>${c.courseName}</td><td>${c.title}</td><td>${c.type}</td><td>${c.uploaderName} (${c.uploaderAccount})</td><td>${new Date(c.uploadedAt).toLocaleDateString('ar-EG')}</td></tr>`).join('')}</tbody></table>` : '<p style="font-size:13px;color:#94a3b8;">لا توجد ملفات مرفوعة بعد من صفحة المقررات الدراسية.</p>'}
    `;
    main.appendChild(card);
  }

  // =========================================================================
  // 5. UNIFIED CROSS-ACCOUNT MESSAGING HUB (Unread, Newest-First, Mark-Read)
  // =========================================================================
  async function initUnifiedMessagingHub() {
    if (!PAGE.endsWith('-messages.html') || !window.messagingDB) return;
    const main = document.querySelector('.main-content') || document.body;
    if (document.getElementById('dt-unified-msg-card')) return;

    const u = getUser() || { name: 'المستخدم', type: 'teacher' };
    const myName = u.name || u.username || u.type;
    const myRole = u.type || 'teacher';

    const contacts = [
      { id: 'admin', name: 'إدارة المدرسة (المدير)', role: 'admin' },
      { id: 'teacher', name: 'المعلم', role: 'teacher' },
      { id: 'student', name: 'الطالب', role: 'student' },
      { id: 'parent', name: 'ولي الأمر', role: 'parent' }
    ].filter(c => c.role !== myRole);

    const card = document.createElement('div');
    card.id = 'dt-unified-msg-card';
    card.className = 'dt-sync-card';
    card.innerHTML = `
      <h3 style="margin:0 0 10px;font-size:16px;">💬 مركز الرسائل الموحد بين الحسابات (مرتّب حسب الأحدث)</h3>
      <div class="dt-msg-hub">
        <div class="dt-msg-threads" id="dt-msg-threads"></div>
        <div class="dt-msg-pane">
          <div id="dt-msg-active-title" style="padding:10px 14px;font-weight:700;border-bottom:1px solid #e2e8f0;background:rgba(74,108,247,0.06);">اختر محادثة</div>
          <div class="dt-msg-list" id="dt-msg-list"></div>
          <div style="display:flex;gap:8px;padding:10px;border-top:1px solid #e2e8f0;">
            <input id="dt-msg-input" type="text" placeholder="اكتب رسالتك هنا..." style="flex:1;padding:8px 12px;border:1px solid #cbd5e1;border-radius:9px;">
            <button id="dt-msg-send" class="dt-pill-btn green">إرسال</button>
          </div>
        </div>
      </div>
    `;
    main.insertBefore(card, main.children[1] || main.firstChild);

    let activePeer = contacts[0];

    async function renderThreadsAndMessages() {
      const all = await window.messagingDB.messages.toArray();
      // Compute latest timestamp & unread count per contact
      const enriched = contacts.map(c => {
        const threadMsgs = all.filter(m =>
          (m.senderRole === myRole && m.receiverRole === c.role) ||
          (m.senderRole === c.role && m.receiverRole === myRole)
        ).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        const last = threadMsgs[threadMsgs.length - 1];
        const unread = threadMsgs.filter(m => m.receiverRole === myRole && !m.read && m.status !== 'read').length;
        return { contact: c, threadMsgs, last, unread, lastTs: last ? new Date(last.timestamp).getTime() : 0 };
      }).sort((a, b) => b.lastTs - a.lastTs); // Newest conversation ALWAYS on top!

      const threadsEl = document.getElementById('dt-msg-threads');
      threadsEl.innerHTML = enriched.map(item => `
        <div class="dt-thread-item ${activePeer && activePeer.role === item.contact.role ? 'active' : ''}" data-role="${item.contact.role}">
          <div style="overflow:hidden;">
            <div style="font-weight:700;font-size:13.5px;">${item.contact.name}</div>
            <div style="font-size:11.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;">
              ${item.last ? item.last.text : 'لا توجد رسائل بعد'}
            </div>
          </div>
          <div style="text-align:left;">
            ${item.unread ? `<span style="background:#ef4444;color:#fff;font-size:11px;font-weight:800;padding:2px 7px;border-radius:10px;">${item.unread}</span>` : ''}
            <div style="font-size:10px;color:#94a3b8;margin-top:3px;">${item.last ? new Date(item.last.timestamp).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'}) : ''}</div>
          </div>
        </div>
      `).join('');

      threadsEl.querySelectorAll('.dt-thread-item').forEach(el => {
        el.addEventListener('click', async () => {
          activePeer = contacts.find(c => c.role === el.dataset.role);
          // Mark messages in this conversation as read!
          const toMark = all.filter(m => m.senderRole === activePeer.role && m.receiverRole === myRole && !m.read);
          for (const m of toMark) {
            await window.messagingDB.messages.update(m.id, { read: true, status: 'read' });
          }
          if (window.dtRefreshUnreadBadges) window.dtRefreshUnreadBadges();
          renderThreadsAndMessages();
        });
      });

      // Render active conversation messages
      const activeData = enriched.find(x => activePeer && x.contact.role === activePeer.role) || enriched[0];
      if (!activeData) return;
      activePeer = activeData.contact;
      document.getElementById('dt-msg-active-title').textContent = 'المحادثة مع: ' + activePeer.name;
      const listEl = document.getElementById('dt-msg-list');
      listEl.innerHTML = activeData.threadMsgs.map(m => `
        <div class="dt-bubble ${m.senderRole === myRole ? 'me' : 'them'}">
          <div style="font-size:10.5px;opacity:0.8;margin-bottom:2px;">${m.sender} • ${new Date(m.timestamp).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})}</div>
          <div>${m.text}</div>
        </div>
      `).join('') || '<div style="text-align:center;color:#94a3b8;margin:auto;">ابدأ المحادثة بكتابة رسالة أدناه.</div>';
      listEl.scrollTop = listEl.scrollHeight;
    }

    async function sendMsg() {
      const inp = document.getElementById('dt-msg-input');
      const txt = (inp.value || '').trim();
      if (!txt || !activePeer) return;
      const dedupeKey = `${myRole}_${activePeer.role}_${txt}_${Math.floor(Date.now() / 3000)}`;
      const dup = await window.messagingDB.messages.where('dedupeKey').equals(dedupeKey).count().catch(() => 0);
      if (dup > 0) return;
      await window.messagingDB.messages.add({
        sender: myName,
        receiver: activePeer.name,
        senderRole: myRole,
        receiverRole: activePeer.role,
        text: txt,
        timestamp: new Date().toISOString(),
        status: 'unread',
        read: false,
        dedupeKey
      });
      inp.value = '';
      renderThreadsAndMessages();
      if (window.dtRefreshUnreadBadges) window.dtRefreshUnreadBadges();
    }

    document.getElementById('dt-msg-send').addEventListener('click', sendMsg);
    document.getElementById('dt-msg-input').addEventListener('keydown', e => { if (e.key === 'Enter') sendMsg(); });
    renderThreadsAndMessages();
    setInterval(renderThreadsAndMessages, 4000);
  }

  function boot() {
    injectHelperStyles();
    initClassManagementAndPicker();
    initTeacherAttendanceSync();
    initCourseContentManager();
    initUnifiedProgressView();
    initUnifiedMessagingHub();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
