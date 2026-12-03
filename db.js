// Dexie Unified Database Management — DT Edu Master Digital Twin (v9) — ISEF Edition
(function(){
  if (!window.Dexie) { console.error('Dexie.js not loaded.'); return; }

  const db = new Dexie('SchoolDB');

  const v7Stores = {
    users: '++id, name, email, type, class, status, registrationDate, avatar, password',
    logs: '++id, userId, action, details, timestamp',
    statistics: 'id, value',
    fees: '++id, studentName, amount, description, dueDate',
    payments: '++id, studentName, amountPaid, datePaid, parentName',
    homework: '++id, childId, title, subject, desc, teacher, assigned, due, submitted, grade, feedback',
    homeworkStats: 'childId, pending, submitted, overdue, completion',
    calendarMarks: '++id, childId, day',
    calendarUpcoming: '++id, childId, type, title, time, desc',
    attendanceStats: 'childId, rate, presentDays, absentDays, lateDays',
    attendanceRecords: '++id, childId, date, checkIn, checkOut, status, dayAr, dayEn, noteAr, noteEn',
    gradesGpa: 'childName, gpa',
    gradesSubjects: '++id, childName, key, total, exam, homework, participation',
    reportSummary: 'childName, overall, rank, attendance, behavior',
    reportSubjects: '++id, childName, key, exam, mid, final, total',
    reportSkills: 'childName, math, language, critical, teamwork, creativity',
    reportAchievements: '++id, childName, icon, titleAr, titleEn, descAr, descEn',
    onlineClasses: '++id, title, subject, date, startTime, endTime, teacherName, status',
    'admin-schedule': 'classId, updatedAt',
    classroomMessages: '++id, classId, sender, text, time, timestamp',
    notifications: '++id, title, message, type, timestamp, status'
  };
  const v8Stores = Object.assign({}, v7Stores, {
    studentSurveys: 'studentKey, studentName, updatedAt',
    sensorLogs: '++id, timestamp, temperature, humidity, light, noise, buzzer, connected, alertTriggered',
    alertThresholds: 'id'
  });
  const v9Stores = Object.assign({}, v8Stores, {
    classes: '++id, name, grade, createdBy, createdAt',
    classAttendance: '++id, [date+classId+studentKey], date, classId, studentKey, studentName, status, teacherName, updatedAt',
    studentLevels: 'studentKey, studentName, classId, level, performanceScore, grade, progressScore, notes, updatedBy, updatedAt',
    studentLevelHistory: '++id, studentKey, level, performanceScore, grade, progressScore, notes, updatedBy, timestamp',
    courseContent: '++id, courseName, classId, title, type, fileName, uploaderName, uploaderAccount, uploadedAt, updatedAt'
  });

  db.version(7).stores(v7Stores);
  db.version(8).stores(v8Stores);
  db.version(9).stores(v9Stores);
  window.db = db;

  // ─── Thresholds ────────────────────────────────────────────────────────────
  window.DT_DEFAULT_THRESHOLDS = { id:'default', tempMin:18, tempMax:28, lightMin:300, lightMax:850, noiseMax:60, humidityMin:30, humidityMax:70 };

  window.getDTThresholds = async function() {
    try {
      const saved = localStorage.getItem('dt_alert_thresholds');
      if (saved) return Object.assign({}, window.DT_DEFAULT_THRESHOLDS, JSON.parse(saved));
      const row = await db.alertThresholds.get('default');
      if (row) return Object.assign({}, window.DT_DEFAULT_THRESHOLDS, row);
    } catch(e) {}
    return Object.assign({}, window.DT_DEFAULT_THRESHOLDS);
  };
  window.saveDTThresholds = async function(cfg) {
    const merged = Object.assign({}, window.DT_DEFAULT_THRESHOLDS, cfg, { id:'default', updatedAt: new Date().toISOString() });
    try { localStorage.setItem('dt_alert_thresholds', JSON.stringify(merged)); } catch(e) {}
    try { await db.alertThresholds.put(merged); } catch(e) {}
    return merged;
  };

  // ─── الصف الثالث أ — 20 طالب (login: student1-student12) ─────────────────
  window.DT_20_STUDENTS = [
    { key:'student1',  name:'أحمد محمد علي',      email:'student1@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student2',  name:'سما سالم حسين',       email:'student2@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student3',  name:'حسين يحيى نصر',       email:'student3@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student4',  name:'آلاء السيد عمر',      email:'student4@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student5',  name:'أحمد نيمو طارق',      email:'student5@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student6',  name:'ملك محمود فتحي',       email:'student6@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student7',  name:'مهند تامر رضا',        email:'student7@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student8',  name:'حبيبة طلال منصور',     email:'student8@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student9',  name:'يوسف صياد مصطفى',     email:'student9@dtedu.edu',  classId:1, class:'الصف الثالث - أ' },
    { key:'student10', name:'عمر خالد إبراهيم',    email:'student10@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student11', name:'مريم حسن محمد',        email:'student11@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student12', name:'يوسف إبراهيم سعيد',   email:'student12@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student13', name:'نور الهدى طارق',       email:'student13@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student14', name:'كريم محمود عادل',      email:'student14@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student15', name:'جنى أحمد حمدي',        email:'student15@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student16', name:'زياد مصطفى سلام',      email:'student16@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student17', name:'سلمى عبد الرحمن',      email:'student17@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student18', name:'أدهم سامي البكري',     email:'student18@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student19', name:'حبيبة علاء الدين',     email:'student19@dtedu.edu', classId:1, class:'الصف الثالث - أ' },
    { key:'student20', name:'آدم شريف الغندور',     email:'student20@dtedu.edu', classId:1, class:'الصف الثالث - أ' }
  ];

  // ─── الصف الثالث ب — 20 طالب ────────────────────────────────────────────
  window.DT_CLASS2_STUDENTS = [
    { key:'c2_s1',  name:'لميس إبراهيم أحمد',   email:'c2s1@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s2',  name:'طارق محمد صالح',       email:'c2s2@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s3',  name:'دنيا علي حسن',          email:'c2s3@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s4',  name:'إبراهيم عادل زكي',     email:'c2s4@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s5',  name:'شيماء أحمد رضا',       email:'c2s5@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s6',  name:'خالد عبد المنعم',      email:'c2s6@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s7',  name:'رنا محمود فتحي',        email:'c2s7@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s8',  name:'عمر إبراهيم سلام',     email:'c2s8@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s9',  name:'مي سعيد حمدي',          email:'c2s9@dtedu.edu',  classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s10', name:'أسامة علي أبو بكر',    email:'c2s10@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s11', name:'تسنيم محمد الشريف',    email:'c2s11@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s12', name:'ضياء الدين أحمد',      email:'c2s12@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s13', name:'لارا مصطفى السيد',     email:'c2s13@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s14', name:'مصطفى عادل جمال',      email:'c2s14@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s15', name:'منى أحمد محمود',        email:'c2s15@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s16', name:'أيمن عبد الرحيم',      email:'c2s16@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s17', name:'فرح علي عبدالله',       email:'c2s17@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s18', name:'ريان خالد عمر',         email:'c2s18@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s19', name:'ياسمين سامي شبل',      email:'c2s19@dtedu.edu', classId:2, class:'الصف الثالث - ب' },
    { key:'c2_s20', name:'قيس أحمد الحسن',       email:'c2s20@dtedu.edu', classId:2, class:'الصف الثالث - ب' }
  ];

  // ─── الصف الرابع أ — 20 طالب ────────────────────────────────────────────
  window.DT_CLASS3_STUDENTS = [
    { key:'c3_s1',  name:'ندى إبراهيم فتحي',     email:'c3s1@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s2',  name:'تامر علي سليم',          email:'c3s2@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s3',  name:'رهف محمد الشرقاوي',    email:'c3s3@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s4',  name:'يحيى أحمد الجمال',     email:'c3s4@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s5',  name:'دينا عمر صبري',          email:'c3s5@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s6',  name:'محمد أحمد البسيوني',   email:'c3s6@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s7',  name:'سلسبيل محمد رضا',      email:'c3s7@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s8',  name:'أنس خالد عبدالله',      email:'c3s8@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s9',  name:'مروة علي أبو زيد',     email:'c3s9@dtedu.edu',  classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s10', name:'ياسر إبراهيم الصغير',  email:'c3s10@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s11', name:'شهد محمد الأسيوطي',   email:'c3s11@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s12', name:'كريم عمر منصور',        email:'c3s12@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s13', name:'إيناس أحمد الحلو',     email:'c3s13@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s14', name:'أحمد عمر التوني',       email:'c3s14@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s15', name:'أميرة محمد صالح',       email:'c3s15@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s16', name:'بلال أحمد الحمدي',     email:'c3s16@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s17', name:'ريم سامي البكري',       email:'c3s17@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s18', name:'علاء الدين محمود',      email:'c3s18@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s19', name:'جيهان أحمد محمد',       email:'c3s19@dtedu.edu', classId:3, class:'الصف الرابع - أ' },
    { key:'c3_s20', name:'مؤمن علي الغندور',     email:'c3s20@dtedu.edu', classId:3, class:'الصف الرابع - أ' }
  ];

  window.DT_ALL_CLASSES = [
    { id:1, name:'الصف الثالث - أ', grade:'الصف الثالث', teacher:'أ. ياسمين طارق', teacherKey:'علوم' },
    { id:2, name:'الصف الثالث - ب', grade:'الصف الثالث', teacher:'أ. محمد أبو بكر', teacherKey:'رياضة' },
    { id:3, name:'الصف الرابع - أ', grade:'الصف الرابع', teacher:'أ. فاطمة حسن',    teacherKey:'عربي'  }
  ];

  window.getUnifiedStudents = async function(classId) {
    try {
      const dbUsers = await db.users.where('type').equals('student').toArray();
      if (dbUsers.length > 0) {
        const allKeys = [...window.DT_20_STUDENTS, ...window.DT_CLASS2_STUDENTS, ...window.DT_CLASS3_STUDENTS];
        return dbUsers.map((u, idx) => {
          const matched = allKeys.find(s => s.email === u.email || s.name === (u.name||'').trim());
          return {
            id: u.id, key: matched ? matched.key : ('student'+(idx+1)),
            name: (u.name||'').trim(), email: u.email||'',
            class: u.class||'الصف الثالث - أ',
            classId: matched ? matched.classId : 1, status: u.status||'active'
          };
        }).filter(s => !classId || Number(s.classId) === Number(classId));
      }
    } catch(e) {}
    const all = [...window.DT_20_STUDENTS, ...window.DT_CLASS2_STUDENTS, ...window.DT_CLASS3_STUDENTS];
    return classId ? all.filter(s => s.classId === Number(classId)) : all;
  };

  window.analyzeStudentSurvey = function(answers) {
    const prefs=[], sensory=[], envTriggers=[], teacherTips=[], activities=[];
    if (answers.q1) prefs.push('طريقة التعلم المفضلة: '+answers.q1);
    if (answers.q2 && answers.q2!=='لا أحتاج ذلك غالبًا') prefs.push('دعم الشرح بالأمثلة والصور: '+answers.q2);
    if (answers.q3) prefs.push('مدة الشرح المفضلة قبل النشاط: '+answers.q3);
    if (answers.q4) activities.push(answers.q4);
    if (answers.q5) prefs.push('نمط العمل المفضل: '+answers.q5);
    if (answers.q6) prefs.push('عامل التركيز الأهم: '+answers.q6);
    if (answers.q10) activities.push('عند صعوبة الدرس: '+answers.q10);
    if (answers.q7==='نعم، بشكل واضح') { sensory.push('تأثر واضح بالأصوات'); envTriggers.push('noise'); teacherTips.push('توفير بيئة هادئة أثناء الأنشطة الفردية.'); }
    else if (answers.q7==='أحيانًا') sensory.push('تأثر جزئي بالأصوات أحيانًا');
    if (answers.q8==='إضاءة هادئة') { sensory.push('تفضيل الإضاءة الهادئة'); envTriggers.push('light_high'); teacherTips.push('مراعاة موضع المقعد بعيداً عن الوهج.'); }
    else if (answers.q8==='إضاءة قوية') { sensory.push('تفضيل الإضاءة القوية'); envTriggers.push('light_low'); teacherTips.push('التأكد من كفاية الإضاءة أثناء القراءة.'); }
    if (answers.q9==='نعم') { sensory.push('حساسية تجاه ارتفاع الحرارة'); envTriggers.push('temp'); teacherTips.push('مراجعة التهوية عند ارتفاع درجة الحرارة.'); }
    if (Array.isArray(answers.q11)) {
      if (answers.q11.includes('الأصوات المرتفعة') && !envTriggers.includes('noise')) { envTriggers.push('noise'); sensory.push('الأصوات المرتفعة تصعّب التركيز'); }
      if (answers.q11.includes('الإضاءة') && !envTriggers.includes('light_high')) { envTriggers.push('light_high'); sensory.push('تأثر التركيز بظروف الإضاءة'); }
      if (answers.q11.includes('درجة الحرارة') && !envTriggers.includes('temp')) { envTriggers.push('temp'); sensory.push('تأثر الراحة بدرجة الحرارة'); }
      if (answers.q11.includes('كثرة الحركة والمشتتات')) { sensory.push('يفضّل تقليل المشتتات البصرية'); teacherTips.push('اختيار مقعد يقلل المشتتات.'); }
    }
    if (answers.q3==='أقل من 10 دقائق') teacherTips.push('تقسيم الشرح إلى فقرات قصيرة (7-10 دقائق).');
    if (teacherTips.length===0) teacherTips.push('تنويع أساليب العرض بين الشرح والأمثلة التطبيقية والتفاعل الصفي.');
    return {
      summary: prefs.join(' • '),
      sensoryNeeds: sensory.length ? sensory : ['لم يُسجّل الطالب تفضيلات حسية خاصة'],
      envTriggers, teacherTips,
      suggestedActivities: activities.length ? activities : ['أمثلة تطبيقية ومناقشة موجهة'],
      disclaimer: 'ملاحظة: هذا الملخص إرشادي مبني على إجابات الطالب ولا يمثل تشخيصًا طبيًا.'
    };
  };

  // ═══════════════════════════════════════════════════════════════════════════
  //  ISEF DEMO SEEDING — 3 Classes × 20 Students + Full Data
  // ═══════════════════════════════════════════════════════════════════════════
  db.open().then(async () => {
    try {
      // Always ensure thresholds
      if (!(await db.alertThresholds.get('default'))) await db.alertThresholds.put(window.DT_DEFAULT_THRESHOLDS);

      const DEMO_VER = 'isef_v5';
      if (localStorage.getItem('dt_demo_seeded') === DEMO_VER) { await _updateStats(); return; }

      // ── Helpers ─────────────────────────────────────────────────────────────
      const isoNow = () => new Date().toISOString();
      const todayISO = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
      function workingDays(n) {
        const days=[]; const d=new Date(); d.setHours(0,0,0,0);
        while(days.length<n){ d.setDate(d.getDate()-1); const dw=d.getDay(); if(dw>=0&&dw<=4) days.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`); }
        return days;
      }
      function dayAr(dateStr) { return ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس'][new Date(dateStr).getDay()]||''; }
      function absent(key,date){ const n=parseInt(key.replace(/\D/g,''))||1; const dh=parseInt(date.replace(/-/g,'').slice(-3)); return ((n*17+dh)%13)===0; }
      function grade(key,subj){ const n=parseInt(key.replace(/\D/g,''))||1; const sh=subj.charCodeAt(0)%5; const base=n<=5?93:(n<=12?79:(n<=17?68:60)); return Math.min(100,base+((n*7+sh*3)%8)); }
      function futureDate(days){ const d=new Date(); d.setDate(d.getDate()+days); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

      const ALL_STUDENTS = [...window.DT_20_STUDENTS, ...window.DT_CLASS2_STUDENTS, ...window.DT_CLASS3_STUDENTS];
      const SUBJECTS = ['الرياضيات','اللغة العربية','اللغة الإنجليزية','العلوم','التاريخ'];
      const CLASS_TEACHERS = { 1:'أ. ياسمين طارق', 2:'أ. محمد أبو بكر', 3:'أ. فاطمة حسن' };
      const CLASS_NAMES = { 1:'الصف الثالث - أ', 2:'الصف الثالث - ب', 3:'الصف الرابع - أ' };

      // ── 1. Classes ───────────────────────────────────────────────────────────
      await db.classes.bulkPut([
        { id:1, name:'الصف الثالث - أ', grade:'الصف الثالث', createdBy:'admin', createdAt:isoNow() },
        { id:2, name:'الصف الثالث - ب', grade:'الصف الثالث', createdBy:'admin', createdAt:isoNow() },
        { id:3, name:'الصف الرابع - أ', grade:'الصف الرابع', createdBy:'admin', createdAt:isoNow() }
      ]);

      // ── 2. Students in users table ───────────────────────────────────────────
      const existingEmails = new Set((await db.users.toArray()).map(u=>(u.email||'').toLowerCase()));
      const toAdd = ALL_STUDENTS.filter(s=>!existingEmails.has(s.email)).map(s=>({
        name:s.name, email:s.email, type:'student', class:s.class, status:'active',
        registrationDate:'2024-09-01', avatar:'', password:'student123', classId:s.classId
      }));
      if (toAdd.length) await db.users.bulkAdd(toAdd);

      // ── 3. Attendance Records (parent view + teacher view) ───────────────────
      const days = workingDays(20);
      const attRecs=[], classAtts=[];
      for(const s of ALL_STUDENTS){
        for(const d of days){
          const isAbs=absent(s.key,d);
          attRecs.push({ childId:s.key, date:d, checkIn:isAbs?'':s.classId===1?'07:30':'07:45', checkOut:isAbs?'':s.classId===1?'13:30':'13:45', status:isAbs?'absent':'present', dayAr:dayAr(d), dayEn:'', noteAr:isAbs?'غياب بعذر':'', noteEn:'' });
          classAtts.push({ date:d, classId:s.classId, studentKey:s.key, studentName:s.name, status:isAbs?'absent':'present', teacherName:CLASS_TEACHERS[s.classId], updatedAt:isoNow() });
        }
        const absDays=days.filter(d=>absent(s.key,d)).length;
        await db.attendanceStats.put({ childId:s.key, rate:Math.round((days.length-absDays)/days.length*100), presentDays:days.length-absDays, absentDays:absDays, lateDays:1 });
      }
      await db.attendanceRecords.bulkAdd(attRecs);
      await db.classAttendance.bulkPut(classAtts);

      // ── 4. Grades ────────────────────────────────────────────────────────────
      const gradeRows=[]; const reportSubjRows=[];
      for(const s of ALL_STUDENTS){
        let gpaSum=0;
        for(const subj of SUBJECTS){
          const tot=grade(s.key,subj); gpaSum+=tot;
          const ex=Math.round(tot*0.6), hw=Math.round(tot*0.2), part=Math.round(tot*0.2);
          gradeRows.push({ childName:s.name, key:subj, total:tot, exam:ex, homework:hw, participation:part });
          reportSubjRows.push({ childName:s.name, key:subj, exam:Math.round(tot*0.4), mid:Math.round(tot*0.3), final:Math.round(tot*0.3), total:tot });
        }
        const gpa=(gpaSum/SUBJECTS.length);
        await db.gradesGpa.put({ childName:s.name, gpa:parseFloat(gpa.toFixed(1)) });
        const n=parseInt(s.key.replace(/\D/g,'')||'1');
        const rank=n<=5?n:(n<=12?n-2:(n<=17?n-5:n-8));
        await db.reportSummary.put({ childName:s.name, overall:parseFloat(gpa.toFixed(1)), rank:Math.max(1,Math.min(20,rank)), attendance:Math.round(93+Math.random()*5), behavior:n<=10?'ممتاز':'جيد جداً' });
        await db.reportSkills.put({ childName:s.name, math:grade(s.key,'الرياضيات'), language:grade(s.key,'اللغة العربية'), critical:Math.min(100,grade(s.key,'العلوم')+3), teamwork:Math.min(100,80+n%10), creativity:Math.min(100,75+n%12) });
        await db.reportAchievements.bulkAdd([
          { childName:s.name, icon:'🏆', titleAr:'تفوق دراسي', titleEn:'Academic Excellence', descAr:'حصل على تقدير ممتاز في الفصل الدراسي', descEn:'Achieved excellent academic grade' }
        ]);
      }
      await db.gradesSubjects.bulkAdd(gradeRows);
      await db.reportSubjects.bulkAdd(reportSubjRows);

      // ── 5. Student Levels ────────────────────────────────────────────────────
      const levelLabels=['ممتاز','ممتاز','جيد جداً','جيد جداً','جيد'];
      const levelRows=[];
      for(const s of ALL_STUDENTS){
        const n=parseInt(s.key.replace(/\D/g,'')||'1');
        const perf=grade(s.key,'الرياضيات');
        const lv=perf>=90?'ممتاز':(perf>=80?'جيد جداً':(perf>=70?'جيد':(perf>=60?'مقبول':'يحتاج دعم')));
        levelRows.push({ studentKey:s.key, studentName:s.name, classId:s.classId, level:lv, performanceScore:perf, grade:perf+'%', progressScore:Math.min(100,perf+5), notes:'', updatedBy:CLASS_TEACHERS[s.classId], updatedAt:isoNow() });
      }
      await db.studentLevels.bulkPut(levelRows);

      // ── 6. Homework ──────────────────────────────────────────────────────────
      const HW_TEMPLATES=[
        { title:'واجب الرياضيات - الوحدة الثانية', subject:'الرياضيات', desc:'حل تمارين صفحة 45-48 وحفظ قواعد المعادلات', dueDays:3 },
        { title:'مقال اللغة العربية', subject:'اللغة العربية', desc:'كتابة مقال عن التعاون والتضامن في 200 كلمة', dueDays:5 },
        { title:'ورقة عمل العلوم', subject:'العلوم', desc:'الإجابة على أسئلة درس الضوء والظل في الكتاب المدرسي', dueDays:2 },
        { title:'تمارين اللغة الإنجليزية', subject:'اللغة الإنجليزية', desc:'Complete Unit 3 exercises: Family & Relationships', dueDays:4 },
        { title:'مراجعة التاريخ - الفصل الثالث', subject:'التاريخ', desc:'مراجعة الفصل الثالث وكتابة ملخص في صفحة واحدة', dueDays:7 }
      ];
      const hwRows=[];
      for(const s of ALL_STUDENTS){
        const n=parseInt(s.key.replace(/\D/g,'')||'1');
        for(let i=0;i<HW_TEMPLATES.length;i++){
          const t=HW_TEMPLATES[i];
          const submitted=n<=15&&i<3; const graded=submitted&&n<=10;
          hwRows.push({ childId:s.key, title:t.title, subject:t.subject, desc:t.desc, teacher:CLASS_TEACHERS[s.classId], assigned:todayISO(), due:futureDate(t.dueDays), submitted:submitted?todayISO():'', grade:graded?grade(s.key,t.subject):null, feedback:graded?'عمل جيد، أحسنت!':'' });
        }
      }
      await db.homework.bulkAdd(hwRows);

      // homework stats per student
      for(const s of ALL_STUDENTS){
        const n=parseInt(s.key.replace(/\D/g,'')||'1');
        await db.homeworkStats.put({ childId:s.key, pending:n<=15?2:3, submitted:n<=15?3:2, overdue:n>15?1:0, completion:n<=15?Math.round((3/5)*100):Math.round((2/5)*100) });
      }

      // ── 7. Fees & Payments ───────────────────────────────────────────────────
      const feeRows=[]; const payRows=[];
      for(const s of ALL_STUDENTS){
        const n=parseInt(s.key.replace(/\D/g,'')||'1');
        feeRows.push({ studentName:s.name, amount:1500, description:'رسوم الفصل الدراسي الأول', dueDate:futureDate(30) });
        feeRows.push({ studentName:s.name, amount:200, description:'رسوم الأنشطة والرحلات', dueDate:futureDate(15) });
        if(n<=12) payRows.push({ studentName:s.name, amountPaid:1500, datePaid:'2024-09-05', parentName:'ولي أمر '+s.name });
      }
      await db.fees.bulkAdd(feeRows);
      await db.payments.bulkAdd(payRows);

      // ── 8. Online Classes ────────────────────────────────────────────────────
      const baseDate = new Date(); baseDate.setDate(baseDate.getDate()-7);
      const onlineClassRows=[
        { title:'شرح درس الكيمياء - العناصر والمركبات', subject:'العلوم', date:days[2]||todayISO(), startTime:'10:00', endTime:'11:00', teacherName:'أ. ياسمين طارق', status:'مكتملة' },
        { title:'مراجعة الرياضيات - الأعداد الصحيحة', subject:'الرياضيات', date:days[4]||todayISO(), startTime:'11:00', endTime:'12:00', teacherName:'أ. محمد أبو بكر', status:'مكتملة' },
        { title:'درس النصوص الأدبية - المتنبي', subject:'اللغة العربية', date:days[1]||todayISO(), startTime:'09:00', endTime:'10:00', teacherName:'أ. فاطمة حسن', status:'مكتملة' },
        { title:'محادثة ومفردات - Dialogue Practice', subject:'اللغة الإنجليزية', date:todayISO(), startTime:'10:00', endTime:'11:00', teacherName:'أ. ياسمين طارق', status:'قادمة' },
        { title:'مراجعة شاملة قبل الاختبار', subject:'العلوم', date:futureDate(2), startTime:'11:00', endTime:'12:30', teacherName:'أ. ياسمين طارق', status:'قادمة' },
        { title:'جلسة أسئلة وأجوبة - الرياضيات', subject:'الرياضيات', date:futureDate(3), startTime:'09:30', endTime:'10:30', teacherName:'أ. محمد أبو بكر', status:'قادمة' }
      ];
      await db.onlineClasses.bulkAdd(onlineClassRows);

      // ── 9. Messages ──────────────────────────────────────────────────────────
      const msgRows=[
        { title:'تحسن أداء الطالب', message:'السلام عليكم، أود إعلامكم بتحسن ملحوظ في أداء الطالب خلال الأسبوع الماضي', type:'info', timestamp:isoNow(), status:'unread' },
        { title:'تذكير برسوم الأنشطة', message:'يرجى العلم بأن آخر موعد لسداد رسوم الأنشطة هو نهاية الشهر الحالي', type:'warning', timestamp:isoNow(), status:'unread' },
        { title:'اجتماع أولياء الأمور', message:'يُدعى أولياء الأمور لحضور الاجتماع الدوري يوم الأربعاء القادم الساعة 5 مساءً', type:'info', timestamp:isoNow(), status:'unread' }
      ];
      await db.notifications.bulkAdd(msgRows);

      // ── 10. Surveys (baseline profiles) ─────────────────────────────────────
      const surveyCount = await db.studentSurveys.count();
      if(surveyCount===0){
        const templates=[
          { q1:'مشاهدة صور ورسومات توضيحية',q2:'دائمًا',q3:'من 10 إلى 20 دقيقة',q4:'حل الأسئلة والتدريبات',q5:'بمفردي',q6:'الهدوء',q7:'نعم، بشكل واضح',q8:'إضاءة متوسطة',q9:'أحيانًا',q10:'فيديو أو رسم توضيحي',q11:['الأصوات المرتفعة'] },
          { q1:'تنفيذ تجربة أو نشاط عملي',q2:'دائمًا',q3:'أقل من 10 دقائق',q4:'الأنشطة العملية',q5:'ضمن مجموعة',q6:'الأنشطة التفاعلية',q7:'أحيانًا',q8:'إضاءة قوية',q9:'نعم',q10:'نشاط عملي',q11:['درجة الحرارة'] },
          { q1:'مشاهدة فيديو تعليمي',q2:'أحيانًا',q3:'من 10 إلى 20 دقيقة',q4:'مشاهدة الشرح والأمثلة',q5:'مع زميل واحد',q6:'الشرح المنظم',q7:'نعم، بشكل واضح',q8:'إضاءة هادئة',q9:'نعم',q10:'أمثلة إضافية',q11:['الأصوات المرتفعة','الإضاءة'] },
          { q1:'الجمع بين أكثر من طريقة',q2:'دائمًا',q3:'تختلف حسب الموضوع',q4:'المناقشة والحوار',q5:'حسب طبيعة النشاط',q6:'وجود أمثلة وتطبيقات',q7:'لا، غالبًا',q8:'إضاءة متوسطة',q9:'أحيانًا',q10:'إعادة الشرح بطريقة مختلفة',q11:['لا توجد مشكلة محددة'] },
          { q1:'الاستماع إلى شرح المعلم',q2:'أحيانًا',q3:'أكثر من 20 دقيقة',q4:'الألعاب التعليمية',q5:'مع زميل واحد',q6:'فترات راحة قصيرة',q7:'نعم، بشكل واضح',q8:'إضاءة هادئة',q9:'نعم',q10:'مساعدة مباشرة من المعلم',q11:['الأصوات المرتفعة','كثرة الحركة والمشتتات'] }
        ];
        const surveyRows=ALL_STUDENTS.map((s,i)=>{ const ans=Object.assign({q11Other:''}, templates[i%templates.length]); return { studentKey:s.key, studentName:s.name, answers:ans, analysis:window.analyzeStudentSurvey(ans), updatedAt:isoNow(), source:'initial_profile' }; });
        await db.studentSurveys.bulkPut(surveyRows);
      }

      // ── 11. Calendar ─────────────────────────────────────────────────────────
      const calRows=[];
      for(const s of ALL_STUDENTS.slice(0,20)){
        calRows.push({ childId:s.key, type:'exam', title:'اختبار الرياضيات', time:futureDate(5), desc:'اختبار نهاية الوحدة الثانية' });
        calRows.push({ childId:s.key, type:'homework', title:'تسليم واجب العلوم', time:futureDate(2), desc:'تسليم ورقة عمل الضوء والظل' });
        calRows.push({ childId:s.key, type:'event', title:'اجتماع أولياء الأمور', time:futureDate(7), desc:'الاجتماع الدوري للفصل الدراسي' });
      }
      await db.calendarUpcoming.bulkAdd(calRows);

      localStorage.setItem('dt_demo_seeded', DEMO_VER);
      await _updateStats();
      console.log('✅ DT Edu ISEF demo data seeded — 3 classes, 60 students');
    } catch(e) { console.warn('DT Edu seed warning:', e); }
  }).catch(e => console.warn('SchoolDB open warning:', e));

  async function _updateStats(){
    try {
      const tS=await db.users.where('type').equals('student').count();
      const tT=await db.users.where('type').equals('teacher').count();
      const tP=await db.users.where('type').equals('parent').count();
      const tA=await db.users.where('type').equals('admin').count();
      await db.statistics.bulkPut([
        {id:'students',value:tS},{id:'teachers',value:tT},{id:'parents',value:tP},{id:'admins',value:tA},{id:'totalUsers',value:tS+tT+tP+tA},{id:'classes',value:3}
      ]);
    } catch(e){}
  }

  // ─── Messaging DB ────────────────────────────────────────────────────────────
  const messagingDB = new Dexie('messagingDB');
  messagingDB.version(1).stores({ messages:"++id,sender,receiver,timestamp,status" });
  messagingDB.version(2).stores({ messages:"++id,sender,receiver,senderRole,receiverRole,timestamp,status,read,dedupeKey" });
  window.messagingDB = messagingDB;

  messagingDB.open().then(async ()=>{
    const c=await messagingDB.messages.count();
    if(c===0){
      const isoNow=()=>new Date().toISOString();
      const msgs=[
        { sender:'أ. ياسمين طارق', receiver:'أحمد محمد علي', senderRole:'teacher', receiverRole:'student', text:'أحسنت في أداء الاختبار الأخير، استمر في التفوق!', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'t_s1_1' },
        { sender:'أحمد محمد علي', receiver:'أ. ياسمين طارق', senderRole:'student', receiverRole:'teacher', text:'شكراً جزيلاً يا أستاذة، هل يمكنكم مساعدتي في موضوع الكيمياء؟', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'s1_t_2' },
        { sender:'أ. ياسمين طارق', receiver:'parent', senderRole:'teacher', receiverRole:'parent', text:'السلام عليكم، أود إعلامكم بتحسن ملحوظ في أداء ابنكم خلال الأسبوع الماضي.', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'t_p1_3' },
        { sender:'ولي أمر', receiver:'أ. ياسمين طارق', senderRole:'parent', receiverRole:'teacher', text:'شكراً يا أستاذة، كيف يمكنني مساعدته في المنزل؟', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'p1_t_4' },
        { sender:'admin', receiver:'teacher', senderRole:'admin', receiverRole:'teacher', text:'تذكير: موعد رفع درجات نهاية الفصل الأول هو الخميس القادم.', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'adm_t_5' },
        { sender:'أ. ياسمين طارق', receiver:'student', senderRole:'teacher', receiverRole:'student', text:'تذكير: غداً اختبار الوحدة الثانية في الرياضيات. المراجعة ضرورية!', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'t_all_6' },
        { sender:'أ. محمد أبو بكر', receiver:'parent', senderRole:'teacher', receiverRole:'parent', text:'يرجى مراجعة أداء ابنكم في مادة الرياضيات، هناك بعض النقاط تحتاج اهتماماً.', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'t2_p_7' },
        { sender:'admin', receiver:'parent', senderRole:'admin', receiverRole:'parent', text:'اجتماع أولياء الأمور الدوري يوم الأربعاء الساعة 5 مساءً. يرجى الحضور.', timestamp:isoNow(), status:'sent', read:false, dedupeKey:'adm_p_8' }
      ];
      await messagingDB.messages.bulkAdd(msgs);
    }
  }).catch(()=>{});

  // ─── Course Videos DB ─────────────────────────────────────────────────────
  const courseVideosDB = new Dexie('courseVideosDB');
  courseVideosDB.version(1).stores({ videos:"++id, title, subject, description, filename, fileBlob, createdAt, teacherName" });
  window.courseVideosDB = courseVideosDB;

  // ─── Payments DB ─────────────────────────────────────────────────────────
  const paymentsDB = new Dexie('PaymentsDB');
  paymentsDB.version(2).stores({ payments:'++id, parentName, studentName, amount, status, date, invoiceId, description, paymentMethod, timestamp' });
  window.paymentsDB = paymentsDB;

  paymentsDB.open().then(async ()=>{
    const c=await paymentsDB.payments.count();
    if(c===0){
      const isoNow=()=>new Date().toISOString();
      const rows=[];
      window.DT_20_STUDENTS.slice(0,12).forEach((s,i)=>{
        rows.push({ parentName:'ولي أمر '+s.name, studentName:s.name, amount:1500, status:'مدفوع', date:'2024-09-05', invoiceId:'INV-'+String(1000+i).padStart(4,'0'), description:'رسوم الفصل الدراسي الأول', paymentMethod:'تحويل بنكي', timestamp:isoNow() });
        if(i<6) rows.push({ parentName:'ولي أمر '+s.name, studentName:s.name, amount:200, status:'مدفوع', date:'2024-09-10', invoiceId:'ACT-'+String(100+i).padStart(4,'0'), description:'رسوم الأنشطة', paymentMethod:'كاش', timestamp:isoNow() });
      });
      await paymentsDB.payments.bulkAdd(rows);
    }
  }).catch(()=>{});

})();
